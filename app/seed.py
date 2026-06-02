"""
Veritabanını örnek verilerle doldurur.
Kullanım: python seed.py
"""
from app.db.database import SessionLocal, engine, Base
from app.models.models import Category, FAQ, User
from passlib.context import CryptContext

Base.metadata.create_all(bind=engine)
db = SessionLocal()
pwd = CryptContext(schemes=["bcrypt"], deprecated="auto")

# ── Admin kullanıcı ────────────────────────────────────────────────────────────
if not db.query(User).filter(User.username == "admin").first():
    admin = User(
        username="admin",
        email="admin@uni.edu.tr",
        full_name="Sistem Yöneticisi",
        hashed_password=pwd.hash("admin123"),
        is_admin=True
    )
    db.add(admin)
    db.commit()
    print("✅ Admin oluşturuldu  →  kullanıcı: admin  |  şifre: admin123")

# ── Kategoriler ────────────────────────────────────────────────────────────────
cats_data = [
    ("📝 Kayıt & Kabul",  "📝"),
    ("🎓 Akademik",       "🎓"),
    ("💰 Burslar",        "💰"),
    ("🏢 Kampüs",         "🏢"),
    ("💻 Teknik",         "💻"),
    ("❓ Genel",          "❓"),
]
for name, icon in cats_data:
    if not db.query(Category).filter(Category.name == name).first():
        db.add(Category(name=name, icon=icon))
db.commit()

def cat(name):
    return db.query(Category).filter(Category.name == name).first()

admin_user = db.query(User).filter(User.username == "admin").first()

# ── Örnek SSS ────────────────────────────────────────────────────────────────
faqs_data = [
    ("Üniversiteye kayıt için hangi belgeler gereklidir?",
     "Lise diploması, YKS sonuç belgesi, nüfus cüzdanı fotokopisi ve ikametgah belgesi gereklidir.",
     "📝 Kayıt & Kabul"),
    ("Burs başvurusu ne zaman yapılır?",
     "Her akademik yılın başında, Eylül ayının ilk iki haftası içinde Sağlık Kültür ve Spor Daire Başkanlığına yapılır.",
     "💰 Burslar"),
    ("Ders kaydını nasıl yapabilirim?",
     "Ders kaydı, akademik takvimde belirtilen tarihler arasında OBS sistemi üzerinden danışman onayıyla gerçekleştirilir.",
     "🎓 Akademik"),
    ("Öğrenci e-posta adresimi nasıl alabilirim?",
     "Kayıt işleminizin tamamlanmasının ardından Bilgi İşlem Dairesi tarafından size e-posta bilgileriniz iletilecektir.",
     "💻 Teknik"),
    ("Yemekhane saatleri nelerdir?",
     "Öğle yemeği 11:30-14:00, akşam yemeği 17:00-19:30 saatleri arasında hizmet vermektedir.",
     "🏢 Kampüs"),
    ("Mezuniyet için kaç kredi tamamlamam gerekiyor?",
     "Lisans programlarında 240 AKTS kredisini tamamlamanız gerekmektedir. Bölüme göre farklılık gösterebilir.",
     "🎓 Akademik"),
]

for question, answer, cat_name in faqs_data:
    if not db.query(FAQ).filter(FAQ.question == question).first():
        db.add(FAQ(
            question=question,
            answer=answer,
            is_approved=True,
            category_id=cat(cat_name).id if cat(cat_name) else None,
            author_id=admin_user.id if admin_user else None
        ))
db.commit()
db.close()
print("✅ Veritabanı örnek verilerle dolduruldu!")
print("🌐 Başlatmak için: uvicorn main:app --reload")