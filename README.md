# ❓ Üniversite SSS Platformu

> **Teknik Tasarım ve Yazılım Mimarisi Dokümanı**

Öğrencilerin akademik ve idari süreçlerde sıkça karşılaştıkları sorulara merkezi bir sistem üzerinden hızlı erişim sağlamalarını amaçlayan web tabanlı bilgi yönetim sistemi.

**Proje:** https://github.com/gulserentulunay/sss_project

**Ekip:**
- Gülseren Tulunay — 202213211035
- İrem Türk — 202213211001
- Latif Polat — 202213211020

---

## 📋 İçindekiler

- [Proje Tanıtımı](#proje-tanıtımı)
- [Amaç ve Kapsam](#amaç-ve-kapsam)
- [Kullanılan Teknolojiler](#kullanılan-teknolojiler)
- [Yazılım Mimarisi](#yazılım-mimarisi)
- [Veritabanı Tasarımı](#veritabanı-tasarımı)
- [API Tasarımı](#api-tasarımı)
- [Güvenlik](#güvenlik)
- [Kurulum](#kurulum)

---

## 🎯 Proje Tanıtımı

Üniversite SSS Platformu; öğrencilerin ihtiyaç duydukları bilgilere zaman kaybetmeden ulaşabilmelerini sağlarken, üniversite birimlerinin tekrar eden soru yükünü azaltmayı hedefleyen bir bilgi yönetim sistemidir. Platform aynı zamanda öğrencilerin sistemde bulunmayan sorular için yeni talep oluşturabilmelerine olanak tanımaktadır.

---

## 🎯 Amaç ve Kapsam

**Amaçlar**
- Bilgiye erişim süresini azaltmak
- Öğrencilerin sık sorulan sorulara tek noktadan ulaşmasını sağlamak
- Üniversite personelinin tekrar eden iş yükünü azaltmak
- Merkezi ve sürdürülebilir bir bilgi havuzu oluşturmak

**Kullanıcı İşlemleri**
- Kayıt olma ve giriş yapma
- Profil yönetimi
- Favorilere soru ekleme
- Yeni soru talebi oluşturma

**Yönetici İşlemleri**
- SSS ekleme, güncelleme, silme
- Kategori yönetimi
- Kullanıcı yönetimi
- Gelen soru taleplerini değerlendirme

---

## 🛠 Kullanılan Teknolojiler

| Teknoloji | Kullanım Amacı |
|-----------|----------------|
| **FastAPI** | REST API geliştirme |
| **SQLAlchemy** | ORM katmanı |
| **SQLite** | Veri depolama |
| **Pydantic** | Veri doğrulama |
| **JWT** | Kimlik doğrulama |
| **bcrypt** | Şifreleme |
| **Uvicorn** | ASGI sunucusu |

**FastAPI tercih sebepleri:** Yüksek performans, otomatik API dokümantasyonu, asenkron çalışma desteği, kolay ölçeklenebilir yapı.

**SQLAlchemy tercih sebepleri:** Veritabanı bağımsızlığı, ORM desteği, daha güvenli sorgular, kod tekrarının azaltılması.

---

## 🏗 Yazılım Mimarisi

Proje **Katmanlı Mimari (Layered Architecture)** prensibine göre geliştirilmiştir.

```
İstemci → REST API (FastAPI) → Business Logic Layer → SQLAlchemy ORM → SQLite
```

| Katman | Sorumluluk |
|--------|------------|
| **Sunum (Presentation)** | HTTP isteklerini alma, doğrulama başlatma, sonuç döndürme |
| **İş Mantığı (Business)** | Yetki kontrolleri, favori işlemleri, rol doğrulamaları |
| **Veri Erişim (Data Access)** | CRUD işlemleri, sorgulama, ilişkisel veri yönetimi |

**İstek akışı:**
1. Kullanıcı isteği gönderir
2. API isteği karşılar
3. JWT doğrulaması yapılır
4. İş mantığı katmanında kurallar uygulanır
5. Veritabanından veri çekilir
6. Sonuç JSON olarak döndürülür

---

## 🗄 Veritabanı Tasarımı

### Tablolar

**User**
| Alan | Tip |
|------|-----|
| id | Integer |
| username | String |
| email | String |
| password | String |
| role | String |

**Category**
| Alan | Tip |
|------|-----|
| id | Integer |
| name | String |

**FAQ**
| Alan | Tip |
|------|-----|
| id | Integer |
| question | Text |
| answer | Text |
| category_id | Integer (FK) |

**Favorite**
| Alan | Tip |
|------|-----|
| id | Integer |
| user_id | Integer (FK) |
| faq_id | Integer (FK) |

**QuestionRequest**
| Alan | Tip |
|------|-----|
| id | Integer |
| user_id | Integer (FK) |
| question_text | Text |
| status | String |

### İlişkiler

```
User ──→ Favorite ──→ FAQ
User ──→ QuestionRequest
Category ──→ FAQ
```

İlişkiler SQLAlchemy Foreign Key mekanizması ile kurulmuştur.

---

## 📡 API Tasarımı

| Method | Endpoint | Açıklama |
|--------|----------|----------|
| `POST` | `/api/auth/register` | Kayıt ol |
| `POST` | `/api/auth/token` | Giriş yap (JWT al) |
| `GET` | `/api/faqs` | SSS listesi |
| `GET` | `/api/faqs/{id}` | Tek SSS detayı |
| `POST` | `/api/faqs` | SSS ekle *(admin)* |
| `PUT` | `/api/faqs/{id}` | SSS güncelle *(admin)* |
| `DELETE` | `/api/faqs/{id}` | SSS sil *(admin)* |
| `GET` | `/api/categories` | Kategori listesi |
| `POST` | `/api/categories` | Kategori ekle *(admin)* |
| `GET` | `/api/requests` | Talep listesi *(admin)* |
| `POST` | `/api/requests` | Soru talebi oluştur |
| `POST` | `/api/requests/{id}/approve` | Talep onayla *(admin)* |
| `DELETE` | `/api/requests/{id}` | Talep reddet *(admin)* |

> Tam dokümantasyon: `/docs` (Swagger UI)

---

## 🔒 Güvenlik

**Şifreleme**
- Şifreler `bcrypt` algoritması ile hashlenmektedir (tek yönlü, güçlü hash)

**Kimlik Doğrulama**
- JWT tabanlı stateless authentication

**Yetkilendirme — RBAC (Role Based Access Control)**

| Yetki | Kullanıcı | Yönetici |
|-------|:---------:|:--------:|
| SSS görüntüleme | ✅ | ✅ |
| Favori ekleme | ✅ | ✅ |
| Soru talebi oluşturma | ✅ | ✅ |
| FAQ yönetimi | ❌ | ✅ |
| Kategori yönetimi | ❌ | ✅ |
| Kullanıcı yönetimi | ❌ | ✅ |
| Talep değerlendirme | ❌ | ✅ |

---

## 🚀 Kurulum

```bash
# Repoyu klonla
git clone https://github.com/gulserentulunay/sss_project.git
cd sss_project

# Sanal ortam oluştur
python -m venv venv
source venv/bin/activate  # Windows: venv\Scripts\activate

# Bağımlılıkları yükle
pip install -r requirements.txt

# Veritabanını başlat ve seed verilerini ekle
python -m app.seed

# Uygulamayı başlat
uvicorn app.main:app --reload
```

Uygulama `http://localhost:8000` adresinde çalışır.

| URL | Açıklama |
|-----|----------|
| `http://localhost:8000` | Ana sayfa |
| `http://localhost:8000/docs` | Swagger API Dokümantasyonu |

**Demo hesap:** `admin` / `admin123`

---

## 📈 Gelecek Planları

- PostgreSQL entegrasyonu
- Redis cache kullanımı
- Docker container desteği
- Mikroservis mimarisine geçiş

---

## 📝 Sonuç

Üniversite SSS Platformu; katmanlı mimari, JWT tabanlı kimlik doğrulama, ORM kullanımı ve modüler proje yapısı sayesinde bakım kolaylığı sağlayan, gelecekteki geliştirmelere uygun bir altyapı sunan modern bir web uygulamasıdır.