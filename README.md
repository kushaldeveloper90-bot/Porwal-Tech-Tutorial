# Porwal Tech Tutorial

Online learning platform with:
- Student dashboard
- Trainer dashboard
- Attendance system
- Video sessions

## Features
- **Role-based Authentication**: Separate dashboards for Admins, Trainers, and Students.
- **Course Management**: Admins can add, edit, and delete courses.
- **Student & Trainer Management**: Admins can onboard new trainers and students.
- **Attendance Tracking**: Trainers can mark attendance and send automated WhatsApp notifications to students.
- **Video Sessions**: Trainers can upload recorded sessions, and students can view them. (Currently uses IndexedDB for local demo storage).

## How to Run
1. Open `index.html` in your browser.
2. (Optional) Run a local development server, e.g., using Python:
   ```bash
   python -m http.server 8000
   ```
   Then visit `http://localhost:8000`.

## Notes
- Styling is powered by the Tailwind CSS CDN.
- Video uploads are currently stored locally in the browser's IndexedDB. In a production environment, this should be migrated to Firebase Storage or Cloudinary.
