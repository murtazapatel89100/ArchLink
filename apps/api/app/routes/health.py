from importlib.metadata import PackageNotFoundError, version

from fastapi import APIRouter
from fastapi.responses import JSONResponse
from sqlalchemy import text

from app.db import SessionDep
from app.schemas import Health

router = APIRouter(tags=["health"])

try:
    VERSION = version("archlink-api")
except PackageNotFoundError:  # running from a source checkout
    VERSION = "0.1.0"


@router.get("/health", response_model=Health, responses={503: {"model": Health}})
def health(session: SessionDep) -> Health | JSONResponse:
    try:
        session.exec(text("SELECT 1"))  # type: ignore[call-overload]
    except Exception:
        body = Health(status="degraded", version=VERSION, database="error")
        return JSONResponse(body.model_dump(), status_code=503)
    return Health(status="ok", version=VERSION, database="ok")
