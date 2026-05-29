import 'dotenv/config';
import bcrypt from 'bcryptjs';
import { PrismaClient, SystemRole } from '@prisma/client';
const prisma = new PrismaClient();
async function upsertUser(email, password, role) {
    const passwordHash = await bcrypt.hash(password, 12);
    return prisma.user.upsert({
        where: { email },
        update: { passwordHash, role, isActive: true, isEmailVerified: true },
        create: { email, passwordHash, role, isActive: true, isEmailVerified: true },
    });
}
async function main() {
    await prisma.organizationSettings.upsert({
        where: { id: 'singleton' },
        update: {
            choirName: 'Vox Amoris',
            tagline: 'Praising God through the gift of music.',
            address: 'Kigali, Rwanda',
            phone: '+250 7xx xxx xxx',
            email: 'info@voxamoris.rw',
            website: 'https://voxamoris.rw',
            currency: 'RWF',
            currencySymbol: 'RWF',
            dateFormat: 'DD/MM/YYYY',
            fiscalYearStart: 1,
            timezone: 'Africa/Kigali',
        },
        create: {
            id: 'singleton',
            choirName: 'Vox Amoris',
            tagline: 'Praising God through the gift of music.',
            address: 'Kigali, Rwanda',
            phone: '+250 7xx xxx xxx',
            email: 'info@voxamoris.rw',
            website: 'https://voxamoris.rw',
            currency: 'RWF',
            currencySymbol: 'RWF',
            dateFormat: 'DD/MM/YYYY',
            fiscalYearStart: 1,
            timezone: 'Africa/Kigali',
        },
    });
    await upsertUser('admin@voxamoris.rw', 'Admin@123!', SystemRole.SUPER_ADMIN);
    await upsertUser('president@voxamoris.rw', 'President@123!', SystemRole.CHOIR_PRESIDENT);
    await upsertUser('treasurer@voxamoris.rw', 'Treasurer@123!', SystemRole.TREASURER);
    await upsertUser('secretary@voxamoris.rw', 'Secretary@123!', SystemRole.SECRETARY);
    await upsertUser('trainer@voxamoris.rw', 'Trainer@123!', SystemRole.CHOIR_TRAINER);
}
main()
    .then(async () => {
    await prisma.$disconnect();
})
    .catch(async (e) => {
    // eslint-disable-next-line no-console
    console.error(e);
    await prisma.$disconnect();
    process.exit(1);
});
