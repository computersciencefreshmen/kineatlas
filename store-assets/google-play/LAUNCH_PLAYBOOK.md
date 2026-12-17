# AnatoFlow Google Play Launch Playbook (`com.anatoflow.app`)

AnatoFlow's native Android Capacitor project (`com.anatoflow.app`) + native Google Play Billing v7 plugin (`PlayBillingPlugin.java`) + strict Play payment isolation + automated `.apk` / `.aab` cloud builds are ready.

---

## 1. Ready-to-Paste Store Listing Copy

### App Title (≤ 30 chars)
- **EN:** `AnatoFlow: 60FPS Living Anatomy`
- **ZH:** `AnatoFlow 肌动流：实时动态运动解剖`

### Short Description (≤ 80 chars)
- **EN:** `Explore 16 60FPS muscles, joints, origin-insertion vectors, Field Cards & quiz.`
- **ZH:** `16组60帧实时肌肉与关节交互图谱：起止点力线、收缩模式、康复现场卡与50题期末自测。`

### Full Description (EN)
```text
Leave static textbook anatomy plates behind. AnatoFlow renders 16 deterministic, 60 FPS interactive anatomical and biomechanical rigs directly on your Android device — built for kinesiology students, sports rehab specialists, coaches, and figure artists.

KEY FEATURES
• 16 Live Parametric Rigs: Inspect Biceps Brachii, Pectoralis Major, Forearm Pronation/Supination, Deltoid, Scapulothoracic 2:1 Rhythm, Rotator Cuff SITS, Hamstrings, Quadriceps (VMO), Thigh Adductors/ITB, Hip Joint Complex, Core Cylinder, Achilles Tendon, Ankle Windlass, Diaphragm, Cardiac Myocardium, and Sarcomere Cross-Bridge sliding.
• 6 Anatomical Dissection Layers: Toggle Origin/Insertion anchors, Force Vectors, Onion-Skin motion arcs, Simplified Geometric Volumes, Deep Layer cutaways, and Bilingual Labels.
• Concentric, Eccentric & Isometric Modes: Scrub frame-by-frame (60 frames) at 0.25x–2x speed and compare real biomechanical telemetry.
• 16 Open Training & Rehab Field Cards: Surface palpation cues, pain compensation signals, 1-minute screening tests, and 3-step activation/strength/release prescriptions.
• 50-Question Sports Anatomy Self-Check: Drill high-yield origin/insertion, innervation, and movement-analysis questions with missed-question links straight into the matching live rig.
• Bilingual EN / 中文 Toggle: Instant switching between English + Latin anatomical terms and Simplified Chinese.

FLEXIBLE ACCESS
• Free Forever: 3 full interactive rigs (Biceps Brachii, Pectoralis Major, Forearm Pronation/Supination), all 16 Training & Rehab Field Cards, and the 50-question quiz.
• New accounts start with a complimentary 3-day full Pro trial (no card required).
• Optional one-time unlocks via Google Play: 14-Day Exam Pass ($9), Pro Lifetime ($39), or Creator Commercial 2-Device ($99) — zero recurring auto-renewal.

Support: support@anatoflow.com
Privacy Policy: https://anatoflow.com/privacy
Account Deletion: https://anatoflow.com/delete-account
```

---

## 2. Google Play Console Store Assets (Already Generated!)
- **App Icon (512×512 PNG):** `store-assets/google-play/icon-512x512.png`
- **Feature Graphic (1024×500 PNG):** `store-assets/google-play/feature-graphic-1024x500.png`
- **Phone Screenshots:** Capture 4–6 clean 9:16 mobile screenshots of the Tissue Studio, Field Card, 50-Q Quiz, and Bilingual Inspector after installing the built `app-debug.apk`.

---

## 3. Google Play Billing In-App Products (3 One-Time Managed Products)

Under **Google Play Console → Monetize → Products → In-app products**, create these **exact 3 Product IDs** (do **not** create subscriptions; all three are one-time managed non-consumable / time-limited unlocks):

| Tier | Exact Product ID | Suggested Price | AnatoFlow Entitlement |
| :--- | :--- | :--- | :--- |
| 14-Day Exam Pass | `anatoflow_sprint_14d` | `$9.00 USD` | Extends Pro access by +14 days |
| Pro Lifetime | `anatoflow_pro_lifetime` | `$39.00 USD` | Permanent Pro (1 active device) |
| Creator Lifetime | `anatoflow_creator_lifetime` | `$99.00 USD` | Permanent Creator (2 devices + commercial) |

### Server-Side Purchase Verification Setup (Vercel)
1. In Google Cloud Console (linked to Play Console API Access), create a **Service Account** with **Financial data & Orders permissions** in Play Console (`View financial data, orders, and cancellation survey responses`).
2. Download the JSON key and add to **Vercel Environment Variables**:
   - `GOOGLE_PLAY_PACKAGE_NAME` = `com.anatoflow.app`
   - `GOOGLE_PLAY_SERVICE_ACCOUNT_JSON` = `<paste full JSON or Base64 string>`
3. Run the idempotent migration in `supabase/schema.sql` (`kine_orders_payment_method_check`) so `'google_play'` orders log cleanly.

---

## 4. App Content & Data Safety Form Answers

- **Privacy Policy URL:** `https://anatoflow.com/privacy`
- **Account Deletion URL:** `https://anatoflow.com/delete-account`
  - **Does your app allow account creation?** Yes (in-app sign up + in-app Account -> Delete Account self-service).
- **App Category:** Education (`Educational`).
- **Health Content Declaration:** Strictly anatomical/biomechanical educational reference; does NOT diagnose, treat, or collect biometric/health data.
- **Data Safety Disclosure:**
  - **Personal Info -> Email address & Name:** Collected for **App functionality & Account management** (encrypted in transit via HTTPS, never sold, not used for ads/tracking).
  - **Financial Info -> Purchase history:** Handled by Google Play Billing; purchase token stored for license fulfillment.

---

## 5. Signing Upload Keystore for Production `.aab` (One-Time 60-Second Command)

Run locally (or in Git Bash) to create your permanent Google Play upload keystore — **back this file up safely and NEVER commit it to git**:

```bash
keytool -genkey -v -keystore anatoflow-upload.jks -keyalg RSA -keysize 2048 -validity 10000 -alias anatoflow-upload
```

Then base64-encode it (e.g. `base64 -w 0 anatoflow-upload.jks` on macOS/Linux/Git Bash) and add these 4 **GitHub Repository Secrets** (`Settings -> Secrets and variables -> Actions`):
- `ANDROID_KEYSTORE_BASE64`
- `ANDROID_KEYSTORE_PASSWORD`
- `ANDROID_KEY_ALIAS` (`anatoflow-upload`)
- `ANDROID_KEY_PASSWORD`

Every push to `main` (or manual Run workflow trigger) will automatically build both `anatoflow-debug-apk` and a Play-Store-ready signed `anatoflow-release-aab` in **GitHub Actions → Android APK & Play Store AAB Build**!

---

## 6. Passing the Mandatory 12-Tester / 14-Day Personal Account Closed Test

1. Download `anatoflow-release-aab` from GitHub Actions artifacts and upload to **Play Console → Testing → Closed testing**.
2. Create a tester email list (e.g., 14–16 Android-using BSU friends / beta testers so even if 2 opt out you stay above 12).
3. Send them the Play Store opt-in link, have at least **12 testers install and keep the app for 14 consecutive days**, and collect 3–4 short feedback notes (e.g., "used 50-Q quiz", "tested squat biomechanics").
4. After Day 14, submit the Production access questionnaire + wait 2–3 days for Play Store public launch!
