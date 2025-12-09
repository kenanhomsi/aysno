# تقرير الحقول الناقصة في التطبيق

## ملخص عام
تم مراجعة جميع الجداول ومقارنتها مع حقول الإدخال في التطبيق. فيما يلي الحقول الناقصة:

---

## 1. جدول Company (الشركات)

### الحقول الموجودة في التطبيق:
- ✅ name
- ✅ industry
- ✅ size_label
- ✅ country

### الحقول الناقصة:
- ❌ **website** - موقع الشركة الإلكتروني
- ❌ **phone** - رقم الهاتف
- ❌ **email** - البريد الإلكتروني
- ❌ **city** - المدينة
- ❌ **address** - العنوان
- ❌ **latitude** - خط العرض (للموقع الجغرافي)
- ❌ **longitude** - خط الطول (للموقع الجغرافي)
- ❌ **status** - الحالة (يوجد default لكن غير قابل للتعديل)
- ❌ **source** - المصدر

---

## 2. جدول Contact (جهات الاتصال)

### الحقول الموجودة في التطبيق:
- ✅ first_name
- ✅ last_name
- ✅ company_id
- ✅ job_title
- ✅ email
- ✅ phone

### الحقول الناقصة:
- ❌ **mobile** - رقم الجوال
- ❌ **whatsapp** - رقم واتساب
- ❌ **is_decision_maker** - هل هو صاحب قرار (boolean)

---

## 3. جدول Opportunity (الفرص)

### الحقول الموجودة في التطبيق:
- ✅ name
- ✅ company_id
- ✅ primary_contact_id
- ✅ stage_id
- ✅ amount

### الحقول الناقصة:
- ❌ **probability** - احتمالية الإغلاق (نسبة مئوية)
- ❌ **expected_close_date** - تاريخ الإغلاق المتوقع
- ❌ **lost_reason** - سبب الخسارة (عندما تكون الحالة lost)

---

## 4. جدول Quote (العروض)

### الحقول الموجودة في التطبيق:
- ✅ company_id
- ✅ opportunity_id
- ✅ total_amount
- ✅ status

### الحقول الناقصة:
- ❌ **quote_date** - تاريخ العرض (يوجد default لكن غير قابل للتعديل)
- ❌ **expiry_date** - تاريخ انتهاء العرض
- ❌ **currency** - العملة (مكتوب hardcoded كـ USD)

---

## 5. جدول Activity (الأنشطة)

### ⚠️ **لا توجد شاشة للأنشطة على الإطلاق!**

جميع الحقول ناقصة:
- ❌ company_id
- ❌ contact_id
- ❌ opportunity_id
- ❌ type_id
- ❌ subject
- ❌ description
- ❌ due_at
- ❌ start_at
- ❌ end_at
- ❌ status
- ❌ outcome
- ❌ assigned_to

---

## 6. جدول Product (المنتجات)

### الحقول الموجودة في التطبيق:
- ✅ name
- ✅ sku
- ✅ category_id
- ✅ base_price
- ✅ currency

**جميع الحقول موجودة ✅**

---

## 7. جدول Quote Item (عناصر العرض)

### ⚠️ **لا توجد واجهة لإدارة عناصر العرض!**

جميع الحقول ناقصة:
- ❌ quote_id
- ❌ product_id
- ❌ description
- ❌ quantity
- ❌ unit_price
- ❌ discount_percent
- ❌ line_total

---

## ملخص الإحصائيات

| الجدول | الحقول الموجودة | الحقول الناقصة | النسبة |
|--------|------------------|----------------|--------|
| Company | 4 | 9 | 31% |
| Contact | 6 | 3 | 67% |
| Opportunity | 5 | 3 | 63% |
| Quote | 4 | 3 | 57% |
| Activity | 0 | 12 | 0% |
| Product | 5 | 0 | 100% |
| Quote Item | 0 | 7 | 0% |

---

## التوصيات

### أولوية عالية:
1. **إنشاء شاشة Activities** - جدول مهم جداً لإدارة الأنشطة
2. **إضافة quote_date و expiry_date** في Quotes
3. **إضافة mobile و whatsapp** في Contacts
4. **إضافة website, phone, email** في Companies

### أولوية متوسطة:
5. **إضافة probability و expected_close_date** في Opportunities
6. **إضافة city, address** في Companies
7. **إضافة is_decision_maker** في Contacts

### أولوية منخفضة:
8. **إضافة latitude, longitude** في Companies (للموقع الجغرافي)
9. **إضافة source** في Companies
10. **إنشاء واجهة Quote Items** لإدارة عناصر العرض

