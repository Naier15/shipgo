import datetime

from sqlalchemy import BigInteger, Column, DateTime, ForeignKey, Integer, String, Boolean
from sqlalchemy.orm import relationship

from .base import Base


class Document(Base):
    __tablename__ = "document"

    id = Column(Integer, primary_key=True, autoincrement=True)
    service_id = Column(Integer, ForeignKey("service.id"), nullable=False)
    service = relationship("Service", back_populates="documents")
    title = Column(String(255), nullable=False)
    type = Column(String(16), nullable=False)
    size = Column(BigInteger, nullable=False)
    primary = Column(Boolean, default=False)
    storage_path = Column(String(1024), nullable=False)
    created_at = Column(
        DateTime(timezone=True),
        nullable=False,
        default=lambda: datetime.datetime.now(datetime.timezone.utc),
    )
    updated_at = Column(
        DateTime(timezone=True),
        nullable=False,
        default=lambda: datetime.datetime.now(datetime.timezone.utc),
        onupdate=lambda: datetime.datetime.now(datetime.timezone.utc),
    )
