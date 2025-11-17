-- user và vai trò
CREATE TABLE "user" (
  id SERIAL PRIMARY KEY,
  email VARCHAR(100) UNIQUE NOT NULL,
  password VARCHAR(255) NOT NULL,
  role VARCHAR(20) NOT NULL DEFAULT 'parent', -- parent|teacher|admin|accountant
  name VARCHAR(100),
  phone VARCHAR(20),
  status SMALLINT NOT NULL DEFAULT 1,
  created_at TIMESTAMP NOT NULL DEFAULT NOW()
);

-- trẻ và liên kết phụ huynh
CREATE TABLE child (
  id SERIAL PRIMARY KEY,
  full_name VARCHAR(120) NOT NULL,
  birth_date DATE NOT NULL,
  gender SMALLINT, -- 1=boy,2=girl
  health_notes TEXT, -- dị ứng, bệnh nền
  photo TEXT,
  created_at TIMESTAMP NOT NULL DEFAULT NOW()
);

CREATE TABLE parent_child (
  id SERIAL PRIMARY KEY,
  child_id INT NOT NULL REFERENCES child(id) ON DELETE CASCADE,
  parent_id INT NOT NULL REFERENCES "user"(id) ON DELETE CASCADE,
  relation VARCHAR(30) NOT NULL, -- father|mother|guardian
  UNIQUE(child_id, parent_id)
);

-- lớp học và xếp lớp theo năm học
CREATE TABLE classroom (
  id SERIAL PRIMARY KEY,
  name VARCHAR(100) NOT NULL,
  grade VARCHAR(30), -- nhà trẻ|mầm|chồi|lá
  school_year VARCHAR(20) NOT NULL,
  capacity INT,
  homeroom_teacher_id INT REFERENCES "user"(id),
  created_at TIMESTAMP NOT NULL DEFAULT NOW()
);

CREATE TABLE enrollment (
  id SERIAL PRIMARY KEY,
  classroom_id INT NOT NULL REFERENCES classroom(id) ON DELETE CASCADE,
  child_id INT NOT NULL REFERENCES child(id) ON DELETE CASCADE,
  enrolled_at DATE NOT NULL DEFAULT CURRENT_DATE,
  status SMALLINT NOT NULL DEFAULT 1, -- 1=active,0=left,2=transferred
  UNIQUE(classroom_id, child_id)
);

-- điểm danh hàng ngày
CREATE TABLE attendance (
  id SERIAL PRIMARY KEY,
  classroom_id INT NOT NULL REFERENCES classroom(id) ON DELETE CASCADE,
  child_id INT NOT NULL REFERENCES child(id) ON DELETE CASCADE,
  date DATE NOT NULL,
  checkin_at TIMESTAMP,
  checkout_at TIMESTAMP,
  status SMALLINT NOT NULL DEFAULT 0, -- 0=absent,1=present,2=excused
  note TEXT,
  proof_photo TEXT,
  UNIQUE(classroom_id, child_id, date)
);

-- sổ ngày của trẻ
CREATE TABLE daily_log (
  id SERIAL PRIMARY KEY,
  child_id INT NOT NULL REFERENCES child(id) ON DELETE CASCADE,
  date DATE NOT NULL,
  meals TEXT, -- mô tả ngắn tình hình ăn uống
  nap_minutes INT,
  toilet_notes TEXT,
  health_status TEXT,
  teacher_note TEXT,
  UNIQUE(child_id, date)
);

-- hoạt động ngoại khóa
CREATE TABLE activity (
  id SERIAL PRIMARY KEY,
  classroom_id INT REFERENCES classroom(id) ON DELETE SET NULL,
  title VARCHAR(200) NOT NULL,
  description TEXT,
  start_at TIMESTAMP,
  end_at TIMESTAMP,
  created_by INT REFERENCES "user"(id),
  created_at TIMESTAMP NOT NULL DEFAULT NOW()
);

CREATE TABLE activity_participation (
  id SERIAL PRIMARY KEY,
  activity_id INT NOT NULL REFERENCES activity(id) ON DELETE CASCADE,
  child_id INT NOT NULL REFERENCES child(id) ON DELETE CASCADE,
  status SMALLINT NOT NULL DEFAULT 1, -- 1=registered,2=attended,0=cancelled
  rating SMALLINT,
  note TEXT,
  UNIQUE(activity_id, child_id)
);

-- tài chính học phí
CREATE TABLE tuition_item (
  id SERIAL PRIMARY KEY,
  code VARCHAR(40) UNIQUE NOT NULL,
  name VARCHAR(120) NOT NULL,
  unit_price NUMERIC(12,2) NOT NULL,
  charge_type SMALLINT NOT NULL DEFAULT 1, -- 1=fixed,2=per_day,3=per_activity
  applicable_grade VARCHAR(30) -- áp dụng theo khối
);

CREATE TABLE invoice (
  id SERIAL PRIMARY KEY,
  child_id INT NOT NULL REFERENCES child(id) ON DELETE CASCADE,
  period_month SMALLINT NOT NULL,
  period_year INT NOT NULL,
  status SMALLINT NOT NULL DEFAULT 0, -- 0=draft,1=issued,2=paid,3=overdue
  total_amount NUMERIC(12,2) NOT NULL DEFAULT 0,
  issued_at TIMESTAMP,
  UNIQUE(child_id, period_month, period_year)
);

CREATE TABLE invoice_line (
  id SERIAL PRIMARY KEY,
  invoice_id INT NOT NULL REFERENCES invoice(id) ON DELETE CASCADE,
  tuition_item_id INT NOT NULL REFERENCES tuition_item(id),
  quantity NUMERIC(12,2) NOT NULL DEFAULT 1,
  unit_price NUMERIC(12,2) NOT NULL,
  amount NUMERIC(12,2) NOT NULL
);

CREATE TABLE payment (
  id SERIAL PRIMARY KEY,
  invoice_id INT NOT NULL REFERENCES invoice(id) ON DELETE CASCADE,
  paid_at TIMESTAMP NOT NULL DEFAULT NOW(),
  method VARCHAR(20), -- cash|transfer
  amount NUMERIC(12,2) NOT NULL,
  receipt_no VARCHAR(50)
);

-- dinh dưỡng và thực đơn
CREATE TABLE food (
  id SERIAL PRIMARY KEY,
  name VARCHAR(120) NOT NULL,
  unit VARCHAR(20) NOT NULL DEFAULT 'g'
);

CREATE TABLE nutrition_ref (
  id SERIAL PRIMARY KEY,
  food_id INT NOT NULL REFERENCES food(id) ON DELETE CASCADE,
  energy_kcal NUMERIC(8,2), protein_g NUMERIC(8,2), fat_g NUMERIC(8,2), carb_g NUMERIC(8,2),
  calcium_mg NUMERIC(8,2), iron_mg NUMERIC(8,2), vitamin_c_mg NUMERIC(8,2)
);

CREATE TABLE recipe (
  id SERIAL PRIMARY KEY,
  name VARCHAR(120) NOT NULL,
  instructions TEXT
);

CREATE TABLE recipe_ingredient (
  id SERIAL PRIMARY KEY,
  recipe_id INT NOT NULL REFERENCES recipe(id) ON DELETE CASCADE,
  food_id INT NOT NULL REFERENCES food(id),
  amount_per_child NUMERIC(10,2) NOT NULL -- định lượng mỗi trẻ theo gram
);

CREATE TABLE menu (
  id SERIAL PRIMARY KEY,
  date DATE NOT NULL,
  meal_type SMALLINT NOT NULL, -- 1=breakfast,2=lunch,3=snack
  recipe_id INT NOT NULL REFERENCES recipe(id),
  UNIQUE(date, meal_type)
);

-- tài sản/CSVC
CREATE TABLE asset (
  id SERIAL PRIMARY KEY,
  code VARCHAR(50) UNIQUE NOT NULL,
  name VARCHAR(150) NOT NULL,
  category VARCHAR(80),
  purchase_date DATE,
  unit_cost NUMERIC(12,2),
  status SMALLINT NOT NULL DEFAULT 1 -- 1=active,0=retired
);

CREATE TABLE asset_allocation (
  id SERIAL PRIMARY KEY,
  asset_id INT NOT NULL REFERENCES asset(id) ON DELETE CASCADE,
  classroom_id INT REFERENCES classroom(id) ON DELETE SET NULL,
  assigned_at TIMESTAMP NOT NULL DEFAULT NOW(),
  note TEXT
);

CREATE TABLE maintenance (
  id SERIAL PRIMARY KEY,
  asset_id INT NOT NULL REFERENCES asset(id) ON DELETE CASCADE,
  maintained_at DATE NOT NULL,
  description TEXT,
  cost NUMERIC(12,2)
);

-- thông báo/email
CREATE TABLE notification (
  id SERIAL PRIMARY KEY,
  to_user_id INT NOT NULL REFERENCES "user"(id) ON DELETE CASCADE,
  title VARCHAR(200) NOT NULL,
  body TEXT NOT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT NOW(),
  read_at TIMESTAMP
);

CREATE TABLE email_queue (
  id SERIAL PRIMARY KEY,
  to_email VARCHAR(120) NOT NULL,
  subject VARCHAR(255) NOT NULL,
  body TEXT NOT NULL,
  scheduled_at TIMESTAMP NOT NULL,
  sent_at TIMESTAMP,
  status SMALLINT NOT NULL DEFAULT 0, -- 0=pending,1=sent,2=failed
  error TEXT
);

-- backup
CREATE TABLE backup (
  id SERIAL PRIMARY KEY,
  name VARCHAR(255) NOT NULL,
  path VARCHAR(255) NOT NULL,
  created_by INT REFERENCES "user"(id),
  file_size VARCHAR(50),
  created_at TIMESTAMP NOT NULL DEFAULT NOW()
);
```
