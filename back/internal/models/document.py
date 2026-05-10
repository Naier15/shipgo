import datetime

from sqlalchemy import BigInteger, Boolean, CheckConstraint, Column, DateTime, ForeignKey, Integer, String
from sqlalchemy.orm import relationship

from .base import Base


class Document(Base):
    __tablename__ = "document"
    __table_args__ = (
        CheckConstraint(
            "(service_id IS NOT NULL AND feedback_id IS NULL) OR "
            "(service_id IS NULL AND feedback_id IS NOT NULL)",
            name="ck_document_service_xor_feedback",
        ),
    )

    id = Column(Integer, primary_key=True, autoincrement=True)
    service_id = Column(Integer, ForeignKey("service.id"), nullable=True, index=True)
    service = relationship("Service", back_populates="documents")
    feedback_id = Column(Integer, ForeignKey("feedback.id"), nullable=True, index=True)
    feedback = relationship("Feedback", back_populates="documents")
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
