function Header() {
  return (
    <header className="col-span-3 flex items-center justify-between border-b border-zinc-800 bg-zinc-900 px-5">
      <h1 className="text-xl font-semibold tracking-tight">Cortex Lab</h1>

      <button className="text-sm text-zinc-300 hover:text-white">Export</button>
    </header>
  );
}

export default Header;
