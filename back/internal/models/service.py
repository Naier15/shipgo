import datetime

from sqlalchemy import Column, DateTime, ForeignKey, Integer, String, Text
from sqlalchemy.orm import relationship

from .base import Base


class Service(Base):
    __tablename__ = "service"

    id = Column(Integer, primary_key=True, autoincrement=True)
    created_at = Column(
        DateTime(timezone=True),
        nullable=False,
        default=lambda: datetime.datetime.now(datetime.timezone.utc),
    )
    archive = Column(DateTime(timezone=True), nullable=True)
    title = Column(String(255), nullable=False)
    description = Column(Text, nullable=True)
    supplier_id = Column(Integer, ForeignKey("supplier.id"), nullable=False, index=True)
    supplier = relationship("Supplier", back_populates="services")
    category_id = Column(Integer, ForeignKey("category.id"), nullable=False, index=True)
    category = relationship("Category", back_populates="services")
    documents = relationship(
        "Document",
        back_populates="service",
        cascade="all, delete-orphan",
    )
