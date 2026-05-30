#!/bin/bash
cd /var/www/projects/apps/vox_mis/apps/web

# Create backup
cp src/app/\(dashboard\)/documents/page.tsx src/app/\(dashboard\)/documents/page.tsx.bak2

# Add ROLE_LABELS definition after imports
sed -i '/^import/a\
\
const ROLE_LABELS: Record<string, string> = {\
  SUPER_ADMIN: "Super Admin",\
  CHOIR_PRESIDENT: "Choir President",\
  TREASURER: "Treasurer",\
  SECRETARY: "Secretary",\
  CHOIR_TRAINER: "Choir Trainer",\
  DEPARTMENT_LEADER: "Department Leader",\
  MEMBER: "Member"\
};' src/app/\(dashboard\)/documents/page.tsx

echo "Fixed! Now rebuild."
