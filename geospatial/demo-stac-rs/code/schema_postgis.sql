-- Clean-Room PostGIS Schema for Sentinel-2 Zonal Metrics & Tile Indexing
-- Author: Xin Liu (https://liux1663.github.io/geospatial/)

CREATE EXTENSION IF NOT EXISTS postgis;

CREATE TABLE IF NOT EXISTS eo_zonal_metrics (
    id              BIGSERIAL PRIMARY KEY,
    aoi_name        TEXT NOT NULL,
    scene_id        TEXT NOT NULL,
    acquired_at     TIMESTAMPTZ NOT NULL,
    cloud_cover_pct REAL NOT NULL,
    valid_pixel_pct REAL NOT NULL,
    ndvi_mean       REAL,
    ndvi_p90        REAL,
    ndwi_mean       REAL,
    geom            GEOMETRY(Polygon, 4326) NOT NULL,
    ingested_at     TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT uq_aoi_scene UNIQUE (aoi_name, scene_id)
);

-- GiST spatial index + BRIN temporal index for fast spatiotemporal time-series queries
CREATE INDEX IF NOT EXISTS idx_eo_zonal_geom ON eo_zonal_metrics USING GIST (geom);
CREATE INDEX IF NOT EXISTS idx_eo_zonal_acquired ON eo_zonal_metrics USING BRIN (acquired_at);

-- Example MVT / Time-Series query for FastAPI / Martin vector tile endpoints:
-- SELECT aoi_name, acquired_at, ndvi_mean, ndvi_p90
-- FROM eo_zonal_metrics
-- WHERE ST_Intersects(geom, ST_MakeEnvelope(-120.6, 36.6, -120.3, 36.9, 4326))
--   AND valid_pixel_pct >= 80.0
-- ORDER BY acquired_at DESC;
