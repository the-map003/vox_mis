#!/bin/bash
cd /var/www/projects/apps/vox_mis/apps/api
export NODE_ENV=production
export PORT=1005
export DATABASE_URL="postgresql://postgres:The_Map003@localhost:5432/vox_amoris?schema=public"
export JWT_SECRET="wJrbQTlRVanSp3HOZTqLA/mLTWsx0r0bJWv2HQxTHPB1hzoRrPXiCUamq8enBmBf"
export JWT_REFRESH_SECRET="IcUA48jKuxnG+gxapGieTxZW5Xps1YuEqTETjLNdPZRm9Lz7PD7culcTq99N0MS0"
export FRONTEND_URL="https://mis-voxamoris.wjpgrouptechnology.com"

# Run with tsx directly
./node_modules/.bin/tsx src/server.ts
