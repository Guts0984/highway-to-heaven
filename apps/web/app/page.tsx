import { AIRPORT_NAME } from '@hth/contracts';

export default function HomePage() {
  return (
    <main className="flex min-h-screen items-center justify-center">
      <h1 className="text-4xl font-semibold">{AIRPORT_NAME}</h1>
    </main>
  );
}
