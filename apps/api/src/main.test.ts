describe('CDC API bootstrap', () => {
  it('initializes the bootstrap entrypoint without throwing', async () => {
    const module = await import('./main');
    expect(module).toBeDefined();
  });
});
