import { expect } from 'chai';
import { ethers } from 'hardhat';

describe('CDC Platform contracts', function () {
  it('deploys the ERC20 token and mints supply', async function () {
    const Token = await ethers.getContractFactory('CDCPlatformToken');
    const token = await Token.deploy(1_000_000_000n * 10n ** 18n);
    await token.waitForDeployment();
    const owner = (await ethers.getSigners())[0].address;
    expect(await token.balanceOf(owner)).to.equal(1_000_000_000n * 10n ** 18n);
  });

  it('deploys treasury and staking contracts', async function () {
    const Token = await ethers.getContractFactory('CDCPlatformToken');
    const token = await Token.deploy(1_000_000_000n * 10n ** 18n);
    await token.waitForDeployment();

    const Treasury = await ethers.getContractFactory('Treasury');
    const treasury = await Treasury.deploy(await token.getAddress());
    await treasury.waitForDeployment();

    const Staking = await ethers.getContractFactory('Staking');
    const staking = await Staking.deploy(await token.getAddress(), 1000n);
    await staking.waitForDeployment();

    expect(await treasury.token()).to.equal(await token.getAddress());
    expect(await staking.stakingToken()).to.equal(await token.getAddress());
  });
});
