# Local infrastructure

The local Compose stack contains PostgreSQL 17, PGSTY SILO for S3-compatible object storage, and Mailpit. These are development services, not production-provider selections.

## SILO image and compatibility

The local storage image is pinned to:

```text
docker.io/pgsty/silo:RELEASE.2026-12-26T00-00-00Z
```

The project owner reported that this image was downloaded locally with digest `sha256:4689ceceda2aa0fd266c3c25036442a5c3af47abff78598a29c6df567c0942b8`. The current execution environment could not inspect the local image because Docker Engine access is denied, so that digest has not been independently reverified here.

PGSTY SILO is an independent, community-maintained MinIO-derived server. It is **not affiliated with, endorsed by, or sponsored by MinIO, Inc.** Its published compatibility notes describe the S3 API, SigV4, `MINIO_*` variables, and object storage layout as compatible. The backend uses AWS SDK S3 commands, `forcePathStyle: true`, its configured region and the existing `MINIO_ENDPOINT`, `MINIO_ACCESS_KEY`, `MINIO_SECRET_KEY`, and `MINIO_BUCKET` settings. Static inspection found no required backend adapter change; runtime compatibility remains unverified.

The container retains service name `minio`, the command `server /data --console-address ":9001"`, the existing root credential variables, `minio_data:/data`, and ports 9000/9001. Local endpoints are the S3 API at `http://localhost:9000` and console at `http://localhost:9001`. The Compose readiness probe is `silo healthcheck ready`; it does not rely on an `mc` healthcheck.

The standard SILO image documentation says it bundles the PGSTY mcli client (documented with the `mc` command name). The documented syntax is `mc alias set ALIAS URL ACCESSKEY SECRETKEY`, followed by `mc mb`, `mc cp`, `mc cat`, `mc rm`, and `mc rb` for the isolated round-trip test. Do not substitute an upstream MinIO client without checking its compatibility.

## Starting and changing storage

Start only the storage and mail services with:

```powershell
docker compose -f infra/compose.yaml up -d minio mailpit
```

This command does not request PostgreSQL recreation. Do not use `docker compose down -v`; it deletes Compose-managed data volumes. The `postgres_data` and `minio_data` volume declarations remain in Compose.

PGSTY's migration guide documents single-node MinIO-to-SILO volume handoff and recommends checking the storage format before an in-place switch. Legacy MinIO filesystem (`fs`) and gateway formats are not supported by the current server; the configured `server /data` layout is expected to be modern erasure format, but the persisted volume was not inspected in this environment. Before using a non-empty `minio_data` volume, verify its format and keep a restorable copy. Never run old and new storage binaries against the same volume simultaneously. A rollback may require restoring the pre-upgrade volume because a previous binary might not understand metadata written after upgrade.

## References

- [PGSTY SILO project](https://github.com/pgsty/silo)
- [SILO download and container guide](https://silo.pgsty.com/download/)
- [SILO compatibility notes](https://silo.pgsty.com/compatibility/)
- [MinIO-to-SILO migration guide](https://silo.pgsty.com/compatibility/migration/)
- [SILO native health checks](https://silo.pgsty.com/compatibility/feature/healthcheck/)
- [SILO Docker Hub image](https://hub.docker.com/r/pgsty/silo)
