const fs = require('fs');
const path = require('path');

const pages = [
  'admin/students', 'admin/trainers', 'admin/courses', 'admin/attendance', 'admin/settings',
  'trainer/batches', 'trainer/attendance', 'trainer/uploads',
  'student/courses', 'student/attendance'
];

const template = (title) => `"use client";

import { motion } from "framer-motion";
import { FolderGit2 } from "lucide-react";

export default function Page() {
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5 }}
      className="space-y-6"
    >
      <div>
        <h1 className="text-3xl font-bold tracking-tight capitalize">${title.replace('/', ' ')}</h1>
        <p className="text-muted-foreground">Manage your ${title.split('/').pop()} here.</p>
      </div>

      <div className="glass-card p-12 flex flex-col items-center justify-center text-center border-dashed border-2 border-border/50">
        <div className="p-4 bg-primary/10 rounded-full mb-4">
          <FolderGit2 className="w-8 h-8 text-primary" />
        </div>
        <h3 className="text-xl font-bold text-foreground mb-2">No Data Yet</h3>
        <p className="text-muted-foreground max-w-sm mb-6">
          This section is currently empty. You can add data or integrate your database to see items here.
        </p>
        <button className="px-4 py-2 bg-primary text-primary-foreground rounded-lg hover:bg-primary/90 transition-colors text-sm font-medium">
          Add New Item
        </button>
      </div>
    </motion.div>
  );
}
`;

pages.forEach(p => {
  const dirPath = path.join(__dirname, '..', 'src', 'app', ...p.split('/'));
  fs.mkdirSync(dirPath, { recursive: true });
  fs.writeFileSync(path.join(dirPath, 'page.js'), template(p));
});

console.log('Pages created successfully!');
