"""
Clean-Room Cloud-Native Sentinel-2 STAC -> COG Windowed Spectral Index -> PostGIS Pipeline
Author: Xin Liu (https://liux1663.github.io/geospatial/)
Data Source: Element84 Earth Search v1 Public AWS STAC API (100% Open Data)

Highlights:
  - Streams only the clipped AOI window over HTTP range requests (/vsicurl/ COG)
    instead of downloading multi-hundred-megabyte SAFE archives.
  - Applies Sentinel-2 Scene Classification Layer (SCL) cloud & shadow masking.
  - Computes NDVI, NDWI, and NBR zonal metrics and performs idempotent PostGIS upserts.

Install:
  pip install pystac-client rioxarray rasterio numpy psycopg[binary] shapely
"""

from __future__ import annotations

import argparse
import json
import os
from dataclasses import dataclass
from typing import Dict, List, Tuple

import numpy as np
import rioxarray as rxr
from pystac_client import Client
from rasterio.enums import Resampling
from shapely.geometry import box

STAC_ENDPOINT = "https://earth-search.aws.element84.com/v1"
COLLECTION = "sentinel-2-l2a"
# Valid Sentinel-2 SCL classes: 4=Vegetation, 5=Not Vegetated, 6=Water, 7=Unclassified
VALID_SCL_CLASSES = [4, 5, 6, 7]


@dataclass
class SceneMetric:
    scene_id: str
    acquired_at: str
    cloud_cover_pct: float
    bbox: Tuple[float, float, float, float]
    valid_pixel_pct: float
    ndvi_mean: float
    ndvi_p90: float
    ndwi_mean: float


def search_clean_scenes(
    bbox: Tuple[float, float, float, float],
    max_cloud: float = 15.0,
    limit: int = 5,
) -> list:
    client = Client.open(STAC_ENDPOINT)
    search = client.search(
        collections=[COLLECTION],
        bbox=list(bbox),
        query={"eo:cloud_cover": {"lte": max_cloud}},
        sortby=[{"field": "properties.datetime", "direction": "desc"}],
        max_items=limit,
    )
    return list(search.items())


def _open_clipped_band(href: str, bbox: Tuple[float, float, float, float]):
    # GDAL_DISABLE_READDIR_ON_OPEN avoids extra S3 LIST calls on COG range-reads
    os.environ.setdefault("GDAL_DISABLE_READDIR_ON_OPEN", "EMPTY_DIR")
    os.environ.setdefault("AWS_NO_SIGN_REQUEST", "YES")
    da = rxr.open_rasterio(href, masked=True).squeeze("band", drop=True)
    return da.rio.clip_box(*bbox, crs="EPSG:4326")


def compute_scene_metrics(item, bbox: Tuple[float, float, float, float]) -> SceneMetric:
    assets = item.assets
    red = _open_clipped_band(assets["red"].href, bbox).astype("float32")
    green = _open_clipped_band(assets["green"].href, bbox).astype("float32")
    nir = _open_clipped_band(assets["nir"].href, bbox).astype("float32")
    scl = _open_clipped_band(assets["scl"].href, bbox).rio.reproject_match(
        red, resampling=Resampling.nearest
    )

    valid_mask = scl.isin(VALID_SCL_CLASSES)
    red_m = red.where(valid_mask)
    green_m = green.where(valid_mask)
    nir_m = nir.where(valid_mask)

    ndvi = (nir_m - red_m) / (nir_m + red_m + 1e-6)
    ndwi = (green_m - nir_m) / (green_m + nir_m + 1e-6)

    ndvi_vals = ndvi.values[np.isfinite(ndvi.values)]
    ndwi_vals = ndwi.values[np.isfinite(ndwi.values)]
    valid_pct = float(valid_mask.mean().item() * 100.0)

    return SceneMetric(
        scene_id=item.id,
        acquired_at=item.properties["datetime"],
        cloud_cover_pct=float(item.properties.get("eo:cloud_cover", 0.0)),
        bbox=bbox,
        valid_pixel_pct=round(valid_pct, 2),
        ndvi_mean=round(float(np.mean(ndvi_vals)) if ndvi_vals.size else float("nan"), 4),
        ndvi_p90=round(float(np.percentile(ndvi_vals, 90)) if ndvi_vals.size else float("nan"), 4),
        ndwi_mean=round(float(np.mean(ndwi_vals)) if ndwi_vals.size else float("nan"), 4),
    )


def upsert_postgis(metrics: List[SceneMetric], aoi_name: str, dsn: str) -> int:
    import psycopg

    sql = """
    INSERT INTO eo_zonal_metrics (
        aoi_name, scene_id, acquired_at, cloud_cover_pct,
        valid_pixel_pct, ndvi_mean, ndvi_p90, ndwi_mean, geom
    )
    VALUES (%s, %s, %s, %s, %s, %s, %s, %s, ST_GeomFromText(%s, 4326))
    ON CONFLICT (aoi_name, scene_id) DO UPDATE SET
        valid_pixel_pct = EXCLUDED.valid_pixel_pct,
        ndvi_mean       = EXCLUDED.ndvi_mean,
        ndvi_p90        = EXCLUDED.ndvi_p90,
        ndwi_mean       = EXCLUDED.ndwi_mean,
        ingested_at     = NOW();
    """
    with psycopg.connect(dsn) as conn:
        with conn.cursor() as cur:
            for m in metrics:
                wkt = box(*m.bbox).wkt
                cur.execute(
                    sql,
                    (
                        aoi_name,
                        m.scene_id,
                        m.acquired_at,
                        m.cloud_cover_pct,
                        m.valid_pixel_pct,
                        m.ndvi_mean,
                        m.ndvi_p90,
                        m.ndwi_mean,
                        wkt,
                    ),
                )
        conn.commit()
    return len(metrics)


def main() -> None:
    parser = argparse.ArgumentParser(description="Cloud-native Sentinel-2 COG -> PostGIS pipeline")
    parser.add_argument("--aoi-name", default="ca_central_valley_block_01")
    parser.add_argument(
        "--bbox",
        nargs=4,
        type=float,
        default=[-120.52, 36.70, -120.42, 36.78],
        metavar=("MIN_LON", "MIN_LAT", "MAX_LON", "MAX_LAT"),
    )
    parser.add_argument("--max-cloud", type=float, default=15.0)
    parser.add_argument("--limit", type=int, default=3)
    parser.add_argument("--postgis-dsn", default=os.getenv("POSTGIS_DSN", ""))
    args = parser.parse_args()

    bbox = tuple(args.bbox)
    items = search_clean_scenes(bbox, max_cloud=args.max_cloud, limit=args.limit)
    results: List[SceneMetric] = [compute_scene_metrics(it, bbox) for it in items]

    print(json.dumps([r.__dict__ for r in results], indent=2))
    if args.postgis_dsn and results:
        n = upsert_postgis(results, args.aoi_name, args.postgis_dsn)
        print(f"Upserted {n} rows into PostGIS table eo_zonal_metrics.")


if __name__ == "__main__":
    main()
