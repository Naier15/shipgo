from sqlalchemy import Column, Integer, String
from sqlalchemy.orm import relationship

from internal.models.base import Base


class Category(Base):
    __tablename__ = "category"

    id = Column(Integer, primary_key=True, autoincrement=True)
    title = Column(String(255), nullable=False)

    orders = relationship("Order", back_populates="category")
