import { useState } from 'react';
import { apiCall, API_BASE_URL } from '../../lib/supabase';
import { projectId, publicAnonKey } from '/utils/supabase/info';

export default function DebugShop() {
  const [testResults, setTestResults] = useState<any>(null);
  const [loading, setLoading] = useState(false);

  async function runTests() {
    setLoading(true);
    const results: any = {
      timestamp: new Date().toISOString(),
      tests: []
    };

    // Test 1: Check configuration
    results.config = {
      projectId,
      apiBaseUrl: API_BASE_URL,
      publicAnonKeyExists: !!publicAnonKey,
      publicAnonKeyPreview: publicAnonKey.substring(0, 50) + '...'
    };

    // Test 2: Health check
    try {
      const healthResponse = await fetch(`${API_BASE_URL}/health`);
      const healthData = await healthResponse.json();
      results.tests.push({
        name: 'Health Check',
        status: healthResponse.ok ? 'PASS' : 'FAIL',
        response: healthData
      });
    } catch (error) {
      results.tests.push({
        name: 'Health Check',
        status: 'ERROR',
        error: (error as Error).message
      });
    }

    // Test 3: Get products (raw fetch)
    try {
      const productsResponse = await fetch(`${API_BASE_URL}/products`, {
        headers: {
          'Authorization': `Bearer ${publicAnonKey}`,
          'Content-Type': 'application/json'
        }
      });
      const productsData = await productsResponse.json();
      results.tests.push({
        name: 'Get Products (Raw Fetch)',
        status: productsResponse.ok ? 'PASS' : 'FAIL',
        statusCode: productsResponse.status,
        productCount: Array.isArray(productsData) ? productsData.length : 'N/A',
        response: productsData
      });
    } catch (error) {
      results.tests.push({
        name: 'Get Products (Raw Fetch)',
        status: 'ERROR',
        error: (error as Error).message
      });
    }

    // Test 4: Get products (via apiCall)
    try {
      const products = await apiCall('/products');
      results.tests.push({
        name: 'Get Products (via apiCall)',
        status: 'PASS',
        productCount: Array.isArray(products) ? products.length : 'N/A',
        products: products
      });
    } catch (error) {
      results.tests.push({
        name: 'Get Products (via apiCall)',
        status: 'ERROR',
        error: (error as Error).message
      });
    }

    setTestResults(results);
    setLoading(false);
  }

  return (
    <div className="min-h-screen bg-[#F2EFEA] p-8">
      <div className="max-w-4xl mx-auto">
        <h1 className="text-3xl font-bold text-[#2B2B2B] mb-6">Shop Debug Panel</h1>
        
        <button
          onClick={runTests}
          disabled={loading}
          className="bg-[#1E3A34] text-white px-6 py-3 rounded-lg font-semibold hover:bg-[#2d5549] transition disabled:opacity-50"
        >
          {loading ? 'Running Tests...' : 'Run Connection Tests'}
        </button>

        {testResults && (
          <div className="mt-8 space-y-4">
            {/* Configuration */}
            <div className="bg-white rounded-lg p-6 border border-[#7C9A87]">
              <h2 className="text-xl font-bold text-[#2B2B2B] mb-4">Configuration</h2>
              <pre className="bg-gray-100 p-4 rounded text-sm overflow-auto">
                {JSON.stringify(testResults.config, null, 2)}
              </pre>
            </div>

            {/* Test Results */}
            {testResults.tests.map((test: any, index: number) => (
              <div 
                key={index}
                className={`bg-white rounded-lg p-6 border-2 ${
                  test.status === 'PASS' ? 'border-green-500' :
                  test.status === 'FAIL' ? 'border-yellow-500' :
                  'border-red-500'
                }`}
              >
                <div className="flex items-center justify-between mb-4">
                  <h3 className="text-lg font-bold text-[#2B2B2B]">{test.name}</h3>
                  <span className={`px-3 py-1 rounded-full text-sm font-semibold ${
                    test.status === 'PASS' ? 'bg-green-100 text-green-700' :
                    test.status === 'FAIL' ? 'bg-yellow-100 text-yellow-700' :
                    'bg-red-100 text-red-700'
                  }`}>
                    {test.status}
                  </span>
                </div>
                
                {test.productCount !== undefined && (
                  <p className="text-[#1E3A34] mb-2">
                    <strong>Product Count:</strong> {test.productCount}
                  </p>
                )}
                
                {test.statusCode !== undefined && (
                  <p className="text-[#1E3A34] mb-2">
                    <strong>Status Code:</strong> {test.statusCode}
                  </p>
                )}
                
                {test.error && (
                  <div className="mb-4">
                    <p className="text-red-600 font-semibold">Error:</p>
                    <p className="text-red-600">{test.error}</p>
                  </div>
                )}
                
                {(test.response || test.products) && (
                  <details className="mt-4">
                    <summary className="cursor-pointer text-[#C8A97E] font-semibold hover:underline">
                      View Full Response
                    </summary>
                    <pre className="bg-gray-100 p-4 rounded text-xs overflow-auto mt-2 max-h-96">
                      {JSON.stringify(test.response || test.products, null, 2)}
                    </pre>
                  </details>
                )}
              </div>
            ))}

            {/* Summary */}
            <div className="bg-white rounded-lg p-6 border border-[#7C9A87]">
              <h2 className="text-xl font-bold text-[#2B2B2B] mb-4">Summary</h2>
              <p className="text-[#1E3A34]">
                <strong>Timestamp:</strong> {testResults.timestamp}
              </p>
              <p className="text-[#1E3A34]">
                <strong>Tests Run:</strong> {testResults.tests.length}
              </p>
              <p className="text-[#1E3A34]">
                <strong>Passed:</strong> {testResults.tests.filter((t: any) => t.status === 'PASS').length}
              </p>
              <p className="text-[#1E3A34]">
                <strong>Failed:</strong> {testResults.tests.filter((t: any) => t.status === 'FAIL').length}
              </p>
              <p className="text-[#1E3A34]">
                <strong>Errors:</strong> {testResults.tests.filter((t: any) => t.status === 'ERROR').length}
              </p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
