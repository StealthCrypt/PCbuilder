'use client';

import { useState, useEffect } from 'react';
import { calculateBottleneck, askAboutBuild } from './actions/ai';
import { getCPUs, getMotherboards } from './actions/db';
import SearchableSelect from './components/SearchableSelect';

// Mock data for parts we can't fetch yet
const mockGpus = [
  { id: 1, name: 'NVIDIA GeForce RTX 4090', price: '$1599' },
  { id: 2, name: 'AMD Radeon RX 7900 XTX', price: '$999' },
  { id: 3, name: 'NVIDIA GeForce RTX 3060', price: '$329' },
];

const mockRam = [
  { id: 1, name: 'Corsair Vengeance 32GB DDR5', price: '$129' },
  { id: 2, name: 'G.Skill Trident Z5 32GB DDR5', price: '$149' },
];

export default function Home() {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const [cpus, setCpus] = useState<any[]>([]);
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const [motherboards, setMotherboards] = useState<any[]>([]);
  
  const [selectedCpu, setSelectedCpu] = useState('');
  const [selectedCpuId, setSelectedCpuId] = useState<number | null>(null);
  const [selectedMotherboard, setSelectedMotherboard] = useState('');
  const [selectedGpu, setSelectedGpu] = useState('');
  const [selectedRam, setSelectedRam] = useState('');
  const [analysis, setAnalysis] = useState('');
  const [loading, setLoading] = useState(false);
  const [chatQuestion, setChatQuestion] = useState('');
  const [chatResponse, setChatResponse] = useState('');
  const [chatLoading, setChatLoading] = useState(false);

  useEffect(() => {
    async function fetchInitialData() {
      try {
        console.log('Page: Fetching initial data...');
        const fetchedCpus = await getCPUs();
        console.log('Page: Fetched CPUs:', fetchedCpus.length);
        const fetchedMotherboards = await getMotherboards();
        console.log('Page: Fetched Motherboards:', fetchedMotherboards.length);
        setCpus(fetchedCpus);
        setMotherboards(fetchedMotherboards);
      } catch (error) {
        console.error('Page: Error fetching initial data:', error);
      }
    }
    fetchInitialData();
  }, []);

  const handleCpuSearch = async (query: string) => {
    if (query.length > 2) {
      const results = await getCPUs(query);
      setCpus(results);
    } else if (query.length === 0) {
      const results = await getCPUs();
      setCpus(results);
    }
  };

  const handleMotherboardSearch = async (query: string) => {
    if (query.length > 2) {
      const results = await getMotherboards(query, selectedCpuId || undefined);
      setMotherboards(results);
    } else if (query.length === 0) {
      const results = await getMotherboards(undefined, selectedCpuId || undefined);
      setMotherboards(results);
    }
  };

  const handleCpuChange = async (cpuName: string) => {
    setSelectedCpu(cpuName);
    const cpu = cpus.find(c => c.model_name === cpuName);
    const newCpuId = cpu?.cpu_id || null;
    setSelectedCpuId(newCpuId);
    
    // Reset motherboard selection when CPU changes (compatibility may change)
    setSelectedMotherboard('');
    
    // Refresh motherboards based on CPU compatibility
    if (newCpuId) {
      console.log('Fetching motherboards compatible with CPU ID:', newCpuId);
      const compatibleMotherboards = await getMotherboards(undefined, newCpuId);
      console.log('Got compatible motherboards:', compatibleMotherboards.length);
      setMotherboards(compatibleMotherboards);
    } else {
      const allMotherboards = await getMotherboards();
      setMotherboards(allMotherboards);
    }
  };

  const handleAnalyze = async () => {
    setLoading(true);
    const parts = {
      cpu: selectedCpu,
      motherboard: selectedMotherboard,
      gpu: selectedGpu,
      ram: selectedRam,
    };
    const result = await calculateBottleneck(parts);
    setAnalysis(result || 'No response');
    setLoading(false);
  };

  const handleAskQuestion = async () => {
    if (!chatQuestion.trim()) return;
    
    setChatLoading(true);
    const parts = {
      cpu: selectedCpu,
      motherboard: selectedMotherboard,
      gpu: selectedGpu,
      ram: selectedRam,
    };
    const result = await askAboutBuild(chatQuestion, parts);
    setChatResponse(result || 'No response');
    setChatLoading(false);
  };

  return (
    <main className="flex min-h-screen flex-col items-center p-24 bg-gray-100 dark:bg-gray-900">
      <h1 className="text-4xl font-bold mb-8 text-gray-900 dark:text-white">PC Builder & AI Analyzer</h1>
      
      <div className="w-full max-w-2xl bg-white dark:bg-gray-800 p-8 rounded-lg shadow-md">
        <div className="mb-6">
          <SearchableSelect
            label="Select CPU"
            placeholder="Search for a CPU..."
            options={cpus.map(cpu => ({
              value: cpu.model_name,
              label: `${cpu.model_name} - $${cpu.price}`
            }))}
            value={selectedCpu}
            onChange={handleCpuChange}
            onSearch={handleCpuSearch}
          />
        </div>

        <div className="mb-6">
          <SearchableSelect
            label="Select Motherboard"
            placeholder="Search for a Motherboard..."
            options={motherboards.map(mb => ({
              value: mb.name,
              label: `${mb.name} - $${mb.price}`
            }))}
            value={selectedMotherboard}
            onChange={setSelectedMotherboard}
            onSearch={handleMotherboardSearch}
          />
        </div>

        <div className="mb-6">
          <SearchableSelect
            label="Select GPU"
            placeholder="Search for a GPU..."
            options={mockGpus.map(gpu => ({
              value: gpu.name,
              label: `${gpu.name} - ${gpu.price}`
            }))}
            value={selectedGpu}
            onChange={setSelectedGpu}
          />
        </div>

        <div className="mb-6">
          <SearchableSelect
            label="Select RAM"
            placeholder="Search for RAM..."
            options={mockRam.map(ram => ({
              value: ram.name,
              label: `${ram.name} - ${ram.price}`
            }))}
            value={selectedRam}
            onChange={setSelectedRam}
          />
        </div>

        <button 
          onClick={handleAnalyze}
          disabled={loading}
          className="w-full bg-blue-600 hover:bg-blue-700 text-white font-bold py-2 px-4 rounded disabled:opacity-50"
        >
          {loading ? 'Analyzing...' : 'Analyze Build with AI'}
        </button>

        {analysis && (
          <div className="mt-8 p-4 bg-gray-50 dark:bg-gray-700 rounded-md border border-gray-200 dark:border-gray-600">
            <h2 className="text-xl font-semibold mb-2 text-gray-900 dark:text-white">AI Analysis Result:</h2>
            <p className="whitespace-pre-wrap text-gray-800 dark:text-gray-200">{analysis}</p>
          </div>
        )}

        {/* Ask Questions Section - Only shows after analysis */}
        {analysis && (
          <div className="mt-8 p-4 bg-gray-50 dark:bg-gray-700 rounded-md border border-gray-200 dark:border-gray-600">
            <h2 className="text-xl font-semibold mb-4 text-gray-900 dark:text-white">Ask About Your Build</h2>
            <div className="flex gap-2">
              <input
                type="text"
                className="flex-1 p-2 border rounded-md dark:bg-gray-600 dark:border-gray-500 dark:text-white"
                placeholder="Ask a question about your build..."
                value={chatQuestion}
                onChange={(e) => setChatQuestion(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && !chatLoading) {
                    handleAskQuestion();
                  }
                }}
              />
              <button
                onClick={handleAskQuestion}
                disabled={chatLoading || !chatQuestion.trim()}
                className="bg-black-500 hover:bg-black-700 text-white font-bold py-2 px-4 rounded disabled:opacity-50"
              >
                {chatLoading ? '...' : 'Ask'}
              </button>
            </div>
            {chatResponse && (
              <div className="mt-4 p-3 bg-white dark:bg-gray-600 rounded-md border border-gray-200 dark:border-gray-500">
                <p className="whitespace-pre-wrap text-gray-800 dark:text-gray-200">{chatResponse}</p>
              </div>
            )}
          </div>
        )}
      </div>
    </main>
  );
}

