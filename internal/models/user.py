from sqlalchemy import Column, Date, DateTime, Integer, String
from sqlalchemy.orm import relationship

from internal.models.base import Base


class User(Base):
    __tablename__ = "user"

    id = Column(Integer, primary_key=True, autoincrement=True)
    surname = Column(String(255), nullable=True)
    name = Column(String(255), nullable=False)
    middle_name = Column(String(255), nullable=True)
    phone = Column(String(50), nullable=True)
    email = Column(String(255), nullable=True)
    birthdate = Column(Date, nullable=True)
    gender = Column(String(20), nullable=True)
    password = Column(String(255), nullable=True)

    sessions = relationship("Session", back_populates="user")
