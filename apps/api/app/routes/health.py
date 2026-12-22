from fastapi import APIRouter
from fastapi.responses import JSONResponse
from sqlalchemy import text

from app import __version__ as VERSION
from app.db import SessionDep
from app.schemas import Health

router = APIRouter(tags=["health"])


@router.get("/health", response_model=Health, responses={503: {"model": Health}})
def health(session: SessionDep) -> Health | JSONResponse:
    try:
        session.exec(text("SELECT 1"))  # type: ignore[call-overload]
    except Exception:
        body = Health(status="degraded", version=VERSION, database="error")
        return JSONResponse(body.model_dump(), status_code=503)
    return Health(status="ok", version=VERSION, database="ok")
