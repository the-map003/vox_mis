import 'dotenv/config';
import bcrypt from 'bcryptjs';
import { PrismaClient, SystemRole, VoicePart, MemberStatus, TransactionType, BudgetStatus, AttendanceType, DocumentCategory, ContributionStatus } from '@prisma/client';
import { faker } from '@faker-js/faker';
import { Decimal } from 'decimal.js';
import QRCode from 'qrcode';
const prisma = new PrismaClient();
async function upsertUser(email, password, role) {
    const passwordHash = await bcrypt.hash(password, 12);
    return prisma.user.upsert({
        where: { email },
        update: { passwordHash, role, isActive: true, isEmailVerified: true },
        create: { email, passwordHash, role, isActive: true, isEmailVerified: true },
    });
}
function memberNumber(n) {
    return `VA-${String(n).padStart(5, '0')}`;
}
function pick(arr) {
    return arr[Math.floor(Math.random() * arr.length)];
}
function randMoney(min, max) {
    return new Decimal(faker.number.int({ min, max })).toDecimalPlaces(2);
}
function rwandaPhone() {
    const last8 = faker.number.int({ min: 10_000_000, max: 99_999_999 });
    return `+250 7${String(last8).padStart(8, '0')}`;
}
function startOfMonth(d) {
    return new Date(d.getFullYear(), d.getMonth(), 1);
}
function addMonths(d, months) {
    return new Date(d.getFullYear(), d.getMonth() + months, d.getDate());
}
async function main() {
    faker.seed(42);
    await prisma.$transaction([
        prisma.auditLog.deleteMany(),
        prisma.notification.deleteMany(),
        prisma.document.deleteMany(),
        prisma.attendance.deleteMany(),
        prisma.event.deleteMany(),
        prisma.transaction.deleteMany(),
        prisma.budgetLine.deleteMany(),
        prisma.budget.deleteMany(),
        prisma.contribution.deleteMany(),
        prisma.member.deleteMany(),
    ]);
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
    const admin = await upsertUser('admin@voxamoris.rw', 'Admin@123!', SystemRole.SUPER_ADMIN);
    const president = await upsertUser('president@voxamoris.rw', 'President@123!', SystemRole.CHOIR_PRESIDENT);
    const treasurer = await upsertUser('treasurer@voxamoris.rw', 'Treasurer@123!', SystemRole.TREASURER);
    const secretary = await upsertUser('secretary@voxamoris.rw', 'Secretary@123!', SystemRole.SECRETARY);
    const trainer = await upsertUser('trainer@voxamoris.rw', 'Trainer@123!', SystemRole.CHOIR_TRAINER);
    // ─── Departments ───────────────────────────────────────────────────────────
    const deptNames = [
        'Soprano Section',
        'Alto Section',
        'Tenor Section',
        'Bass Section',
        'Liturgy Committee',
        'Finance Committee',
    ];
    const departments = await Promise.all(deptNames.map((name) => prisma.department.upsert({
        where: { name },
        update: { isActive: true },
        create: { name, description: `${name} of Vox Amoris`, isActive: true },
    })));
    // ─── Contribution Types ───────────────────────────────────────────────────
    const contributionTypes = await Promise.all([
        prisma.contributionType.upsert({
            where: { name: 'Monthly Dues' },
            update: { defaultAmount: new Decimal(5000).toFixed(2), isRecurring: true, isActive: true },
            create: {
                name: 'Monthly Dues',
                description: 'Monthly choir dues',
                defaultAmount: new Decimal(5000).toFixed(2),
                isRecurring: true,
                isActive: true,
            },
        }),
        prisma.contributionType.upsert({
            where: { name: 'Uniform Levy' },
            update: { defaultAmount: new Decimal(15000).toFixed(2), isRecurring: false, isActive: true },
            create: {
                name: 'Uniform Levy',
                description: 'Uniform levy',
                defaultAmount: new Decimal(15000).toFixed(2),
                isRecurring: false,
                isActive: true,
            },
        }),
        prisma.contributionType.upsert({
            where: { name: 'Event Levy' },
            update: { defaultAmount: new Decimal(10000).toFixed(2), isRecurring: false, isActive: true },
            create: {
                name: 'Event Levy',
                description: 'Event levy',
                defaultAmount: new Decimal(10000).toFixed(2),
                isRecurring: false,
                isActive: true,
            },
        }),
        prisma.contributionType.upsert({
            where: { name: 'Special Project Fund' },
            update: { defaultAmount: new Decimal(20000).toFixed(2), isRecurring: false, isActive: true },
            create: {
                name: 'Special Project Fund',
                description: 'Special project fund',
                defaultAmount: new Decimal(20000).toFixed(2),
                isRecurring: false,
                isActive: true,
            },
        }),
    ]);
    // ─── Categories ───────────────────────────────────────────────────────────
    const incomeCategoryNames = [
        'Member Contributions',
        'Donations',
        'Performance Fees',
        'Grants',
        'Fundraising',
        'Other Income',
    ];
    const expenseCategoryNames = [
        'Rehearsal Venue',
        'Music & Scores',
        'Uniforms',
        'Transport',
        'Events & Programs',
        'Administration',
        'Equipment',
        'Other Expenses',
    ];
    const incomeCategories = await Promise.all(incomeCategoryNames.map((name) => prisma.incomeCategory.upsert({
        where: { name },
        update: { isActive: true },
        create: { name, description: `${name} income`, isActive: true },
    })));
    const expenseCategories = await Promise.all(expenseCategoryNames.map((name) => prisma.expenseCategory.upsert({
        where: { name },
        update: { isActive: true },
        create: { name, description: `${name} expense`, isActive: true },
    })));
    // ─── Members + linked users ───────────────────────────────────────────────
    const voiceParts = [
        ...Array.from({ length: 10 }, () => VoicePart.SOPRANO),
        ...Array.from({ length: 8 }, () => VoicePart.ALTO),
        ...Array.from({ length: 8 }, () => VoicePart.TENOR),
        ...Array.from({ length: 8 }, () => VoicePart.BASS),
        ...Array.from({ length: 4 }, () => VoicePart.MEZZO_SOPRANO),
        ...Array.from({ length: 2 }, () => VoicePart.BARITONE),
    ];
    const statuses = [
        ...Array.from({ length: 35 }, () => MemberStatus.ACTIVE),
        ...Array.from({ length: 3 }, () => MemberStatus.INACTIVE),
        ...Array.from({ length: 2 }, () => MemberStatus.ALUMNI),
    ];
    // shuffle arrays deterministically-ish with faker
    faker.helpers.shuffle(voiceParts);
    faker.helpers.shuffle(statuses);
    const baseJoin = new Date();
    const members = [];
    for (let i = 0; i < 40; i++) {
        const firstName = faker.person.firstName();
        const lastName = faker.person.lastName();
        const email = `member${i + 1}@voxamoris.rw`;
        const passwordHash = await bcrypt.hash('Member@123!', 12);
        const user = await prisma.user.upsert({
            where: { email },
            update: { passwordHash, role: SystemRole.MEMBER, isActive: true, isEmailVerified: true },
            create: { email, passwordHash, role: SystemRole.MEMBER, isActive: true, isEmailVerified: true },
        });
        const joinDate = faker.date.between({ from: addMonths(baseJoin, -60), to: baseJoin });
        const department = pick(departments);
        const qrToken = `voxamoris:${user.id}`;
        const qrCodeUrl = await QRCode.toDataURL(qrToken, { margin: 1, width: 256 });
        const vp = voiceParts[i];
        const st = statuses[i];
        const member = await prisma.member.upsert({
            where: { userId: user.id },
            update: {
                firstName,
                lastName,
                memberNumber: memberNumber(i + 1),
                voicePart: vp,
                status: st,
                departmentId: department.id,
                joinDate,
                phone: rwandaPhone(),
                whatsappNumber: rwandaPhone(),
                city: 'Kigali',
                country: 'Rwanda',
                occupation: faker.person.jobTitle(),
                skills: faker.helpers.arrayElements(['Solfège', 'Organizing', 'Leadership', 'Teaching', 'Arranging', 'Sound', 'Finance', 'Liturgical planning'], { min: 1, max: 3 }),
                isBaptized: faker.datatype.boolean({ probability: 0.7 }),
                isConfirmed: faker.datatype.boolean({ probability: 0.6 }),
                emergencyContactName: faker.person.fullName(),
                emergencyContactPhone: rwandaPhone(),
                qrCodeUrl,
            },
            create: {
                userId: user.id,
                memberNumber: memberNumber(i + 1),
                firstName,
                lastName,
                voicePart: vp,
                status: st,
                departmentId: department.id,
                joinDate,
                phone: rwandaPhone(),
                whatsappNumber: rwandaPhone(),
                city: 'Kigali',
                country: 'Rwanda',
                occupation: faker.person.jobTitle(),
                skills: faker.helpers.arrayElements(['Solfège', 'Organizing', 'Leadership', 'Teaching', 'Arranging', 'Sound', 'Finance', 'Liturgical planning'], { min: 1, max: 3 }),
                isBaptized: faker.datatype.boolean({ probability: 0.7 }),
                isConfirmed: faker.datatype.boolean({ probability: 0.6 }),
                emergencyContactName: faker.person.fullName(),
                emergencyContactPhone: rwandaPhone(),
                qrCodeUrl,
            },
        });
        members.push(member);
    }
    // ─── Contributions: 18 months for active members ──────────────────────────
    const monthly = contributionTypes.find((t) => t.name === 'Monthly Dues');
    const today = new Date();
    const start = startOfMonth(addMonths(today, -17));
    const activeMembers = members.filter((m) => m.status === MemberStatus.ACTIVE);
    for (const m of activeMembers) {
        for (let k = 0; k < 18; k++) {
            const due = startOfMonth(addMonths(start, k));
            const statusRoll = faker.number.int({ min: 1, max: 100 });
            const status = statusRoll <= 75
                ? ContributionStatus.PAID
                : statusRoll <= 90
                    ? ContributionStatus.PENDING
                    : ContributionStatus.OVERDUE;
            const amount = new Decimal(monthly.defaultAmount.toString());
            const paidDate = status === ContributionStatus.PAID
                ? faker.date.between({ from: due, to: addMonths(due, 1) })
                : null;
            await prisma.contribution.create({
                data: {
                    memberId: m.id,
                    contributionTypeId: monthly.id,
                    amount: amount.toFixed(2),
                    dueDate: due,
                    paidDate,
                    status,
                    paymentMethod: status === ContributionStatus.PAID ? pick(['Cash', 'Mobile Money', 'Bank']) : null,
                    receiptNumber: status === ContributionStatus.PAID
                        ? `RCT-${m.memberNumber}-${due.getFullYear()}${String(due.getMonth() + 1).padStart(2, '0')}`
                        : null,
                    periodMonth: due.getMonth() + 1,
                    periodYear: due.getFullYear(),
                    recordedById: status === ContributionStatus.PAID ? treasurer.id : null,
                },
            });
        }
    }
    // ─── Transactions: 30 months history ──────────────────────────────────────
    const months30Start = startOfMonth(addMonths(today, -29));
    for (let k = 0; k < 30; k++) {
        const monthStart = startOfMonth(addMonths(months30Start, k));
        const txCount = faker.number.int({ min: 4, max: 10 });
        for (let t = 0; t < txCount; t++) {
            const isIncome = faker.datatype.boolean({ probability: 0.55 });
            const date = faker.date.between({ from: monthStart, to: addMonths(monthStart, 1) });
            if (isIncome) {
                await prisma.transaction.create({
                    data: {
                        type: TransactionType.INCOME,
                        amount: randMoney(20000, 400000).toFixed(2),
                        description: faker.helpers.arrayElement([
                            'Monthly collections',
                            'Donation received',
                            'Performance fee',
                            'Fundraising proceeds',
                        ]),
                        date,
                        reference: `INC-${date.getFullYear()}${String(date.getMonth() + 1).padStart(2, '0')}-${faker.string.alphanumeric({ length: 6, casing: 'upper' })}`,
                        incomeCategoryId: pick(incomeCategories).id,
                        recordedById: treasurer.id,
                        isApproved: true,
                        approvedById: admin.id,
                        approvedAt: date,
                    },
                });
            }
            else {
                await prisma.transaction.create({
                    data: {
                        type: TransactionType.EXPENSE,
                        amount: randMoney(15000, 300000).toFixed(2),
                        description: faker.helpers.arrayElement([
                            'Transport reimbursements',
                            'Rehearsal venue contribution',
                            'Purchase of scores',
                            'Administrative supplies',
                            'Equipment maintenance',
                        ]),
                        date,
                        reference: `EXP-${date.getFullYear()}${String(date.getMonth() + 1).padStart(2, '0')}-${faker.string.alphanumeric({ length: 6, casing: 'upper' })}`,
                        expenseCategoryId: pick(expenseCategories).id,
                        recordedById: treasurer.id,
                        isApproved: faker.datatype.boolean({ probability: 0.85 }),
                        approvedById: admin.id,
                        approvedAt: date,
                    },
                });
            }
        }
    }
    // ─── Budget: current fiscal year + lines ──────────────────────────────────
    const year = today.getFullYear();
    const budgetStart = new Date(year, 0, 1);
    const budgetEnd = new Date(year, 11, 31);
    const allocations = expenseCategories.map((c) => ({
        category: c,
        allocated: randMoney(300000, 2000000),
    }));
    const budget = await prisma.budget.create({
        data: {
            name: `Annual Budget ${year}`,
            fiscalYear: year,
            startDate: budgetStart,
            endDate: budgetEnd,
            status: BudgetStatus.APPROVED,
            totalAmount: allocations.reduce((acc, x) => acc.plus(x.allocated), new Decimal(0)).toFixed(2),
            notes: 'Approved budget for current fiscal year',
            createdById: treasurer.id,
            approvedById: admin.id,
            approvedAt: today,
        },
    });
    const budgetLines = [];
    for (const a of allocations.slice(0, 8)) {
        const line = await prisma.budgetLine.create({
            data: {
                budgetId: budget.id,
                expenseCategoryId: a.category.id,
                description: `${a.category.name} allocation`,
                allocatedAmount: a.allocated.toFixed(2),
                spentAmount: randMoney(0, Math.floor(a.allocated.toNumber() * 0.6)).toFixed(2),
            },
        });
        budgetLines.push(line);
    }
    // ─── Events: 20 past + 5 upcoming with attendance ─────────────────────────
    const eventTypes = [
        AttendanceType.REHEARSAL,
        AttendanceType.MASS,
        AttendanceType.MEETING,
        AttendanceType.EVENT,
    ];
    const pastEvents = [];
    for (let i = 0; i < 20; i++) {
        const date = faker.date.between({ from: addMonths(today, -18), to: addMonths(today, -1) });
        pastEvents.push(await prisma.event.create({
            data: {
                title: faker.helpers.arrayElement([
                    'Sunday Mass Choir Service',
                    'Weekly Rehearsal',
                    'Choir Meeting',
                    'Special Concert',
                    'Feast Day Celebration',
                ]),
                description: faker.lorem.sentences({ min: 1, max: 2 }),
                type: pick(eventTypes),
                eventDate: date,
                location: faker.helpers.arrayElement(['St. Michael Parish', 'Kigali Cathedral', 'Choir Hall', 'Community Center']),
                createdById: secretary.id,
            },
        }));
    }
    for (let i = 0; i < 5; i++) {
        const date = faker.date.between({ from: addMonths(today, 0), to: addMonths(today, 3) });
        await prisma.event.create({
            data: {
                title: faker.helpers.arrayElement(['Upcoming Rehearsal', 'Upcoming Mass Service', 'Upcoming Meeting', 'Upcoming Event']),
                description: faker.lorem.sentences({ min: 1, max: 2 }),
                type: pick(eventTypes),
                eventDate: date,
                location: faker.helpers.arrayElement(['Kigali Cathedral', 'Choir Hall', 'Parish Grounds']),
                createdById: secretary.id,
            },
        });
    }
    // attendance for past events (all members, realistic)
    for (const e of pastEvents) {
        for (const m of members) {
            const presentProb = m.status === MemberStatus.ACTIVE ? 0.78 : 0.35;
            const present = faker.datatype.boolean({ probability: presentProb });
            await prisma.attendance.create({
                data: {
                    eventId: e.id,
                    memberId: m.id,
                    present,
                    checkedAt: present
                        ? faker.date.between({ from: e.eventDate, to: new Date(e.eventDate.getTime() + 2 * 60 * 60 * 1000) })
                        : null,
                },
            });
        }
    }
    // ─── Documents: 10 sample docs ────────────────────────────────────────────
    const docCats = [
        DocumentCategory.FINANCIAL,
        DocumentCategory.MUSICAL,
        DocumentCategory.ADMINISTRATIVE,
        DocumentCategory.EVENT,
        DocumentCategory.MEMBER,
    ];
    for (let i = 0; i < 10; i++) {
        await prisma.document.create({
            data: {
                title: faker.helpers.arrayElement([
                    'Rehearsal Schedule',
                    'Mass Songs List',
                    'Budget Summary',
                    'Meeting Minutes',
                    'Event Program',
                    'Membership Form',
                ]),
                description: faker.lorem.sentence(),
                category: pick(docCats),
                fileUrl: 'https://example.com/document.pdf',
                filePublicId: null,
                fileName: `document-${i + 1}.pdf`,
                fileSize: faker.number.int({ min: 120_000, max: 2_500_000 }),
                mimeType: 'application/pdf',
                uploadedById: admin.id,
                isPublic: faker.datatype.boolean({ probability: 0.2 }),
                tags: faker.helpers.arrayElements(['choir', 'finance', 'music', 'admin', 'event'], { min: 1, max: 3 }),
            },
        });
    }
}
main()
    .then(async () => {
    await prisma.$disconnect();
})
    .catch(async (e) => {
    console.error(e);
    await prisma.$disconnect();
    process.exit(1);
});
