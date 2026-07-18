const { PrismaClient } = require('@prisma/client');

const prisma = new PrismaClient();

async function main() {
  const roles = [
    { name: 'SUPER_ADMIN', slug: 'super-admin', description: 'Full platform access' },
    { name: 'ADMIN', slug: 'admin', description: 'Administrative access' },
    { name: 'MODERATOR', slug: 'moderator', description: 'Support and moderation access' },
    { name: 'USER', slug: 'user', description: 'Standard user access' },
  ];

  for (const role of roles) {
    await prisma.role.upsert({
      where: { slug: role.slug },
      update: {},
      create: role,
    });
  }

  const permissions = [
    { name: 'Create Users', slug: 'create-users', action: 'CREATE', description: 'Create users' },
    { name: 'Read Users', slug: 'read-users', action: 'READ', description: 'Read users' },
    { name: 'Update Users', slug: 'update-users', action: 'UPDATE', description: 'Update users' },
    { name: 'Delete Users', slug: 'delete-users', action: 'DELETE', description: 'Delete users' },
    { name: 'Manage Treasury', slug: 'manage-treasury', action: 'MANAGE', description: 'Manage treasury' },
  ];

  for (const permission of permissions) {
    await prisma.permission.upsert({
      where: { slug: permission.slug },
      update: {},
      create: permission,
    });
  }

  const adminRole = await prisma.role.findUnique({ where: { slug: 'admin' } });
  const superAdminRole = await prisma.role.findUnique({ where: { slug: 'super-admin' } });
  const userRole = await prisma.role.findUnique({ where: { slug: 'user' } });
  const manageTreasury = await prisma.permission.findUnique({ where: { slug: 'manage-treasury' } });

  if (adminRole && manageTreasury) {
    await prisma.rolePermission.upsert({
      where: { roleId_permissionId: { roleId: adminRole.id, permissionId: manageTreasury.id } },
      update: {},
      create: { roleId: adminRole.id, permissionId: manageTreasury.id },
    });
  }

  if (superAdminRole && manageTreasury) {
    await prisma.rolePermission.upsert({
      where: { roleId_permissionId: { roleId: superAdminRole.id, permissionId: manageTreasury.id } },
      update: {},
      create: { roleId: superAdminRole.id, permissionId: manageTreasury.id },
    });
  }

  const superAdminUser = await prisma.user.upsert({
    where: { email: 'admin@cdcplatform.local' },
    update: {},
    create: {
      email: 'admin@cdcplatform.local',
      username: 'superadmin',
      passwordHash: 'changeme',
      isActive: true,
      roles: { create: [{ role: { connect: { slug: 'super-admin' } } }] },
      admin: { create: { role: 'SUPER_ADMIN' } },
      wallets: { create: [{ address: 'wallet-super-admin', type: 'MAIN', balance: 100000, currency: 'USD' }] },
      settings: { create: [{ namespace: 'profile', key: 'theme', value: { mode: 'dark' } }] },
      notifications: { create: [{ title: 'Welcome', message: 'Welcome to CDC Platform', type: 'SUCCESS' }] },
    },
  });

  await prisma.user.upsert({
    where: { email: 'user@cdcplatform.local' },
    update: {},
    create: {
      email: 'user@cdcplatform.local',
      username: 'sampleuser',
      passwordHash: 'changeme',
      isActive: true,
      roles: { create: [{ role: { connect: { slug: 'user' } } }] },
      wallets: { create: [{ address: 'wallet-sample-user', type: 'MAIN', balance: 2500, currency: 'USD' }] },
      referralsSent: { create: [{ referredUserId: superAdminUser.id, status: 'ACTIVE', rewardAmount: 50 }] },
      sessions: { create: [{ tokenHash: 'seed-session-token', device: 'Desktop', ipAddress: '127.0.0.1', userAgent: 'Seed Script', expiresAt: new Date(Date.now() + 86400000) }] },
      notifications: { create: [{ title: 'Account Ready', message: 'Your account is ready', type: 'INFO' }] },
    },
  });

  await prisma.treasury.upsert({
    where: { id: 'treasury-main' },
    update: {},
    create: {
      id: 'treasury-main',
      name: 'Platform Treasury',
      balance: 500000,
      currency: 'USD',
      description: 'Primary treasury for platform operations',
    },
  });
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
