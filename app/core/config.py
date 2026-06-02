from pydantic_settings import BaseSettings

class Settings(BaseSettings):
    APP_NAME: str = "Üniversite SSS Platformu"
    SECRET_KEY: str = "gizli-anahtar-buraya-guvenlibir-bir-sey-yazin"
    ALGORITHM: str = "HS256"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 60 * 24  # 1 gün
    DATABASE_URL: str = "sqlite:///./sss.db"

settings = Settings()