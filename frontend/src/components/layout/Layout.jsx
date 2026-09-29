import Sidebar from './Sidebar';

export default function Layout({ children, title }) {
  return (
    <div className="flex min-h-screen">
      <Sidebar />
      <main className="flex-1 p-8 max-w-[1400px]">
        {title && (
          <h1 className="text-2xl font-semibold text-gray-900 mb-6">{title}</h1>
        )}
        {children}
      </main>
    </div>
  );
}