#!/bin/bash
# Backup the original file
cp src/app/(dashboard)/documents/page.tsx src/app/(dashboard)/documents/page.tsx.bak

# Fix the TypeScript error by adding type safety
sed -i 's/ROLE_LABELS\[roles\[0\]\]/ROLE_LABELS[roles[0] as keyof typeof ROLE_LABELS]/g' src/app/(dashboard)/documents/page.tsx
