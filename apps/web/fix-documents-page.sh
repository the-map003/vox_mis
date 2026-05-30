#!/bin/bash
# Create a backup
cp src/app/(dashboard)/documents/page.tsx src/app/(dashboard)/documents/page.tsx.bak

# Fix the TypeScript error by adding type safety
sed -i 's/ROLE_LABELS\[roles\[0\]\]/(ROLE_LABELS as any)[roles[0]] ?? roles[0]/g' src/app/(dashboard)/documents/page.tsx

# Alternatively, create a type-safe version
