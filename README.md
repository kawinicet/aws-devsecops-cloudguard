# 🛡️ AWS CloudGuard — Automated CI/CD & DevSecOps Pipeline on AWS Free Tier

โปรเจควิชา Cloud Computing เน้นการลงมือปฏิบัติจริง (Implementation) ด้วยการสร้างระบบ **Automated CI/CD & DevSecOps Pipeline** สำหรับตรวจสอบความปลอดภัยทุกขั้นตอน (Shift-Left Security) และนำไปติดตั้งบน **AWS Cloud (Free Tier)** แบบอัตโนมัติ พร้อมหน้าเว็บ **Interactive Security Dashboard** และสไลด์นำเสนอครบชุด

---

## 🗺️ 1. แผนผังสถาปัตยกรรมและการทำงาน (System Architecture)

```mermaid
flowchart LR
    subgraph Dev["👨‍💻 Developer"]
        A["Git Push Code\n(Node.js / Express)"]
    end

    subgraph Pipeline["🛡️ DevSecOps CI/CD Pipeline (GitHub Actions / AWS CodeBuild)"]
        B["🔑 Gate 1: Gitleaks\n(Secret Detection)"]
        C["🧪 Gate 2: ESLint & Jest\n(SAST & API Security Test)"]
        D["📦 Gate 3: npm audit\n(SCA Dependency Check)"]
        E["🐳 Gate 4: Docker Build\n& Aqua Trivy Scan"]
    end

    subgraph AWS["☁️ AWS Cloud (100% Free Tier)"]
        F["📦 Amazon ECR\n(Optional Image Registry)"]
        G["🖥️ Amazon EC2 (t2/t3.micro)\nDocker Non-Root Runtime"]
        H["🩺 Gate 6: Runtime Helmet.js\n& /api/health Check"]
    end

    A --> B --> C --> D --> E
    E -->|Pass All Security Gates| F
    E -->|SSH Auto-Deploy| G
    F -.-> G
    G --> H
```

---

## 📂 2. โครงสร้างไฟล์ในโปรเจค

* [`src/app.js`](src/app.js) & [`src/server.js`](src/server.js) — โค้ด Backend REST API ที่ติดตั้ง **Helmet.js** (Security Headers), **Express Rate Limit** (กัน Brute-force/DDoS) และ API จำลองการสแกนความปลอดภัย
* [`src/public/index.html`](src/public/index.html) — หน้าเว็บ **AWS CloudGuard DevSecOps Dashboard** สำหรับเปิดโชว์ตอนนำเสนอ มีปุ่มกดจำลองเหตุการณ์ช่องโหว่ 5 รูปแบบ
* [`tests/app.test.js`](tests/app.test.js) — ชุดทดสอบ Automated Unit & Security Headers Test ด้วย `Jest` และ `Supertest`
* [`Dockerfile`](Dockerfile) & [`docker-compose.yml`](docker-compose.yml) — การทำ **Container Hardening** (Multi-stage build, Alpine OS patching, Non-root user `nodejs:1001`, Healthcheck)
* [`.github/workflows/devsecops-pipeline.yml`](.github/workflows/devsecops-pipeline.yml) — ไฟล์ Pipeline หลักบน **GitHub Actions** ครบ 4 Jobs (Gitleaks -> SAST/SCA/Jest -> Docker Build & Trivy Scan -> Deploy to AWS EC2/ECR)
* [`buildspec.yml`](buildspec.yml), [`appspec.yml`](appspec.yml), และโฟลเดอร์ [`scripts/`](scripts/) — ไฟล์สำหรับรันบน **AWS CodePipeline + CodeBuild + CodeDeploy** (กรณีอยากโชว์ AWS Native ล้วน)
* [`presentation/slides.html`](presentation/slides.html) — **สไลด์ Presentation 8 หน้า** เปิดด้วยเว็บเบราว์เซอร์แล้วกดปุ่มลูกศรซ้าย-ขวาเพื่อพรีเซนต์ได้ทันที!

---

## 🛠️ 3. แผนผังและคู่มือการติดตั้งบน AWS Free Tier (Step-by-Step)

```mermaid
flowchart TD
    S1["Step 1: สร้าง AWS EC2 (Ubuntu 24.04, t2.micro / t3.micro Free Tier)"]
    S2["Step 2: ตั้งค่า Security Group เปิด Port 22 (SSH), 80 (HTTP), 3000"]
    S3["Step 3: ใส่สคริปต์ scripts/ec2-setup.sh ในช่อง User Data เพื่อลง Docker อัตโนมัติ"]
    S4["Step 4: นำโค้ดขึ้น GitHub และตั้งค่า GitHub Secrets (EC2_HOST, EC2_SSH_KEY)"]
    S5["Step 5: สั่ง git push origin main เพื่อรัน DevSecOps Pipeline อัตโนมัติ!"]

    S1 --> S2 --> S3 --> S4 --> S5
```

### ขั้นตอนที่ 1: สร้างเครื่องเซิร์ฟเวอร์ AWS EC2 (ฟรี 750 ชม./เดือน)
1. ล็อกอินเข้า **AWS Management Console** เลือก Region `ap-southeast-1` (Singapore)
2. ไปที่บริการ **EC2** -> คลิก **Launch instance**
3. ตั้งชื่อ: `aws-cloudguard-devsecops`
4. เลือก OS Image (AMI): **Ubuntu Server 24.04 LTS** (Free tier eligible)
5. เลือก Instance Type: **`t2.micro`** หรือ **`t3.micro`** (มีป้าย *Free tier eligible*)
6. สร้าง **Key pair (login)** แบบ `.pem` แล้วดาวน์โหลดเก็บไว้ในเครื่องคอมพิวเตอร์
7. ในหัวข้อ **Network settings (Security Group)** ให้ติ๊กเปิด:
   * `Allow SSH traffic from Anywhere` (Port `22`)
   * `Allow HTTP traffic from the internet` (Port `80`)
8. เลื่อนลงมาที่ **Advanced details** -> ช่อง **User data** ให้คัดลอกโค้ดในไฟล์ [`scripts/ec2-setup.sh`](scripts/ec2-setup.sh) ไปวาง (เพื่อให้ EC2 ติดตั้ง Docker เองอัตโนมัติตั้งแต่เปิดเครื่องครั้งแรก)
9. กด **Launch instance**

### ขั้นตอนที่ 2: ตั้งค่า GitHub Repository & Secrets
1. สร้าง Repository ใหม่บน GitHub แล้ว Push โค้ดชุดนี้ขึ้นไป
2. ไปที่แถบ **Settings** ของ GitHub Repo -> **Secrets and variables** -> **Actions** -> กด **New repository secret** แล้วเพิ่มค่าดังนี้:
   * `EC2_HOST` = ใส่เลข **Public IPv4 address** ของเครื่อง AWS EC2
   * `EC2_USER` = ใส่ `ubuntu`
   * `EC2_SSH_KEY` = เปิดไฟล์ `.pem` ด้วย Notepad แล้วคัดลอกข้อความทั้งหมด (รวมบรรทัด `-----BEGIN...` ถึง `-----END...`) ไปวาง
   * *(Optional กรณีต้องการส่ง Image เข้า Amazon ECR ด้วย)* เพิ่ม `AWS_ACCESS_KEY_ID` และ `AWS_SECRET_ACCESS_KEY`

---

## 🎬 4. สคริปต์สำหรับการทำ Live Demo หน้าชั้นเรียน (ใช้เวลา 5-7 นาที)

### ช่วงที่ 1: เปิดสไลด์นำเสนอ (2 นาที)
1. ดับเบิลคลิกเปิดไฟล์ [`presentation/slides.html`](presentation/slides.html) ในเบราว์เซอร์ (กด `F11` เพื่อเปิดเต็มจอ)
2. ใช้ปุ่มลูกศร `➡️` อธิบายปัญหาของ CI/CD แบบเดิม, แผนผังสถาปัตยกรรม 6 ด่านความปลอดภัย, และการคุมงบ AWS Free Tier

### ช่วงที่ 2: โชว์หน้าเว็บ Dashboard & Interactive Simulator (2 นาที)
1. เปิดเข้าหน้าเว็บแอปพลิเคชันที่ `http://<EC2_PUBLIC_IP>` (หรือรันในเครื่องตัวเองที่ `http://localhost:3000`)
2. ชี้ให้ดูสถานะ **6 / 6 PASSED**, ชื่อ Hostname ของเครื่องเซิร์ฟเวอร์ และการรันด้วย Non-root user (`nodejs UID 1001`)
3. **ไฮไลต์ตอน Demo:** กดปุ่มในกล่อง **Interactive DevSecOps Simulator** ทีละปุ่ม:
   * กดปุ่ม **`1. จำลองทำ AWS Key หลุดในโค้ด`** -> หน้าจอจะแสดงผลว่าด่าน **Gitleaks** ตรวจเจอคีย์ `AKIA...` และสั่ง **BLOCKED** ทันที!
   * กดปุ่ม **`3. จำลองใช้ Docker Image ไม่ปลอดภัย`** -> หน้าจอจะแสดงผลว่าด่าน **Aqua Trivy** ตรวจเจอ CVE และบล็อกไม่ให้ขึ้น AWS
   * กดปุ่มสีเขียว **`5. จำลองส่งโค้ดปลอดภัยตามมาตรฐาน`** -> สถานะกลับมาเขียวครบทั้ง 6 ด่าน

### ช่วงที่ 3: โชว์ Pipeline ทำงานจริงบน GitHub Actions (2 นาที)
1. เปิดหน้า GitHub แถบ **Actions** ให้ดู Workflow **`🛡️ AWS DevSecOps CI/CD Pipeline`** ที่เรียงเป็นกราฟ 4 Stages สวยงาม:
   * `🔑 1. Secret Detection (Gitleaks)`
   * `🧪 2. SAST, SCA & Unit Tests`
   * `🐳 3. Build & Trivy Container Scan`
   * `☁️ 4. Deploy to AWS EC2 Free Tier`
2. *(ทริคเรียกคะแนนพิเศษจากอาจารย์)* ลองแก้ข้อความบนหน้าเว็บเล็กน้อยแล้วสั่ง `git commit` + `git push` สดๆ เพื่อให้เห็น Pipeline วิ่งตรวจความปลอดภัยจนนำไปอัปเดตบน AWS EC2 อัตโนมัติ!

---

## 🧹 5. วิธีปิดระบบหลังพรีเซนต์จบเพื่อไม่ให้เสียเงิน (Clean Up)
* เข้าไปที่หน้า **AWS EC2 Console** -> เลือก Instance `aws-cloudguard-devsecops` -> กด **Instance state** -> **Terminate (delete) instance**
* หากมีการสร้าง Image ใน **Amazon ECR** ให้ลบ Repository ในหน้า ECR ออกด้วย
