export default function Home({ onStart }) {
  return (
    <div className="max-w-4xl mx-auto p-10">
      <h1 className="text-4xl font-bold text-gray-900 mb-3">Measure Objects Using Your Camera</h1>
      <p className="text-gray-600 mb-6 max-w-xl">
        AI-powered platform to measure real-world objects, estimate weight from material, and analyze food.
      </p>
      <button onClick={onStart} className="bg-blue-600 hover:bg-blue-700 text-white px-5 py-2.5 rounded-lg">
        Start Measuring
      </button>
    </div>
  );
}