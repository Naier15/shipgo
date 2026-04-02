import datetime
from sqlalchemy import Column, DateTime, Integer, String
from sqlalchemy.orm import relationship

from .base import Base


class User(Base):
    __tablename__ = "user"

    id = Column(Integer, primary_key=True, autoincrement=True)
    registed_at = Column(DateTime, nullable=True, default=lambda: datetime.datetime.now())
    surname = Column(String(255), nullable=True)
    name = Column(String(255), nullable=False)
    middle_name = Column(String(255), nullable=True)
    phone = Column(String(50), nullable=True)
    email = Column(String(255), nullable=True)
    password = Column(String(255), nullable=True)

    sessions = relationship("Session", back_populates="user")
    supplier = relationship("Supplier", back_populates="created_by_user")
