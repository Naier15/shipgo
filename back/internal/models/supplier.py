import datetime

from sqlalchemy import Column, DateTime, ForeignKey, Integer, JSON, String, Text
from sqlalchemy.orm import relationship

from .base import Base


class Supplier(Base):
    __tablename__ = "supplier"

    id = Column(Integer, primary_key=True, autoincrement=True)
    created_at = Column(
        DateTime(timezone=True),
        nullable=False,
        default=lambda: datetime.datetime.now(datetime.timezone.utc),
    )
    user_id = Column(Integer, ForeignKey("user.id"), nullable=True)
    title = Column(String(255), nullable=False)
    inn = Column(String(12), nullable=True)
    kpp = Column(String(9), nullable=True)
    orgn = Column(String(15), nullable=True)
    bank_name = Column(String(255), nullable=True)
    bank_account = Column(String(20), nullable=True)
    bik = Column(String(9), nullable=True)
    corr_account = Column(String(20), nullable=True)
    address = Column(String(512), nullable=True)
    phone = Column(String(50), nullable=True)
    director = Column(String(255), nullable=True)
    license = Column(String(255), nullable=True)
    comment = Column(Text, nullable=True)
    visibles = Column(JSON, nullable=True)

    services = relationship("Service", back_populates="supplier")
    user = relationship("User", back_populates="supplier")
