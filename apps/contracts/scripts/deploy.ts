import { ethers } from 'hardhat';

async function main() {
  const [deployer] = await ethers.getSigners();
  const token = await ethers.deployContract('CDCPlatformToken', [1_000_000_000n * 10n ** 18n]);
  await token.waitForDeployment();

  const treasury = await ethers.deployContract('Treasury', [await token.getAddress()]);
  await treasury.waitForDeployment();

  const staking = await ethers.deployContract('Staking', [await token.getAddress(), 1000n]);
  await staking.waitForDeployment();

  console.log('Token deployed to:', await token.getAddress());
  console.log('Treasury deployed to:', await treasury.getAddress());
  console.log('Staking deployed to:', await staking.getAddress());
  console.log('Deployer:', deployer.address);
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
