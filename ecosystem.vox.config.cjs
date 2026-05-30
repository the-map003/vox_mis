module.exports = {
  apps: [
    {
      name: 'vox-mis-api',
      cwd: '/var/www/projects/apps/vox_mis/apps/api',
      script: 'tsx',
      args: 'src/server.ts',
      interpreter: 'node',
      env: {
        NODE_ENV: 'production',
        PORT: 1005,
        DATABASE_URL: "postgresql://postgres:The_Map003@localhost:5432/vox_amoris?schema=public",
        JWT_SECRET: "wJrbQTlRVanSp3HOZTqLA/mLTWsx0r0bJWv2HQxTHPB1hzoRrPXiCUamq8enBmBf",
        JWT_REFRESH_SECRET: "IcUA48jKuxnG+gxapGieTxZW5Xps1YuEqTETjLNdPZRm9Lz7PD7culcTq99N0MS0",
        FRONTEND_URL: "https://mis-voxamoris.wjpgrouptechnology.com"
      },
      error_file: '/var/log/vox-mis-api-error.log',
      out_file: '/var/log/vox-mis-api-out.log',
      time: true,
      autorestart: true,
      watch: false,
      max_memory_restart: '1G'
    },
    {
      name: 'vox-mis-web',
      cwd: '/var/www/projects/apps/vox_mis/apps/web',
      script: 'pnpm',
      args: 'dev -- -p 1006',
      interpreter: 'node',
      env: {
        NODE_ENV: 'development',
        NEXT_PUBLIC_API_URL: "https://api-mis-voxamoris.wjpgrouptechnology.com/api/v1",
        NEXT_PUBLIC_APP_URL: "https://mis-voxamoris.wjpgrouptechnology.com"
      },
      error_file: '/var/log/vox-mis-web-error.log',
      out_file: '/var/log/vox-mis-web-out.log',
      time: true,
      autorestart: true,
      watch: false,
      max_memory_restart: '1G'
    }
  ]
};
