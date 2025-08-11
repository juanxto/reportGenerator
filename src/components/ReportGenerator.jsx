import React, { useState, useEffect } from 'react';
import { Upload, FileText, BarChart3, PieChart, TrendingUp, Download, Eye, Plus, Loader2, Trash2 } from 'lucide-react';
import { LineChart, Line, BarChart, Bar, PieChart as RechartsPieChart, Cell, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';

const API_BASE_URL = 'http://localhost:8000';

const ReportGenerator = () => {
  const [data, setData] = useState([]);
  const [columns, setColumns] = useState([]);
  const [selectedColumns, setSelectedColumns] = useState({ x: '', y: '' });
  const [chartType, setChartType] = useState('bar');
  const [reportName, setReportName] = useState('');
  const [savedReports, setSavedReports] = useState([]);
  const [loading, setLoading] = useState(false);
  const [chartData, setChartData] = useState([]);
  const [statistics, setStatistics] = useState(null);
  const [chartImage, setChartImage] = useState('');

  // Load saved reports on component mount
  useEffect(() => {
    loadSavedReports();
  }, []);

  // Update chart when selection changes
  useEffect(() => {
    if (selectedColumns.x && selectedColumns.y && data.length > 0) {
      generateChart();
    }
  }, [selectedColumns, chartType, data]);

  const loadSavedReports = async () => {
    try {
      const response = await fetch(`${API_BASE_URL}/reports`);
      const result = await response.json();
      setSavedReports(result.reports || []);
    } catch (error) {
      console.error('Error loading reports:', error);
    }
  };

  const handleFileUpload = async (event) => {
    const file = event.target.files[0];
    if (!file || file.type !== 'text/csv') {
      alert('Please select a CSV file');
      return;
    }

    setLoading(true);
    try {
      const formData = new FormData();
      formData.append('file', file);

      const response = await fetch(`${API_BASE_URL}/upload-csv`, {
        method: 'POST',
        body: formData,
      });

      const result = await response.json();
      
      if (result.status === 'success') {
        setData(result.data);
        setColumns(result.info.columns);
        
        // Reset selections
        setSelectedColumns({ x: '', y: '' });
        setChartData([]);
        setStatistics(null);
        setChartImage('');
      } else {
        alert(`Error: ${result.message}`);
      }
    } catch (error) {
      console.error('Upload error:', error);
      alert('Error uploading file');
    } finally {
      setLoading(false);
    }
  };

  const generateChart = async () => {
    if (!selectedColumns.x || !selectedColumns.y || !data.length) return;

    setLoading(true);
    try {
      const response = await fetch(`${API_BASE_URL}/generate-chart`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          data,
          x_column: selectedColumns.x,
          y_column: selectedColumns.y,
          chart_type: chartType,
          title: reportName || `${selectedColumns.y} by ${selectedColumns.x}`
        }),
      });

      const result = await response.json();
      setChartData(result.chart_data);
      setStatistics(result.statistics);
      setChartImage(result.chart_image);
    } catch (error) {
      console.error('Chart generation error:', error);
      alert('Error generating chart');
    } finally {
      setLoading(false);
    }
  };

  const saveReport = async () => {
    if (!reportName.trim() || !chartData.length) {
      alert('Please enter a report name and generate a chart first');
      return;
    }
    
    setLoading(true);
    try {
      const response = await fetch(`${API_BASE_URL}/save-report`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          name: reportName,
          chart_config: {
            chart_type: chartType,
            x_column: selectedColumns.x,
            y_column: selectedColumns.y,
            title: reportName
          },
          data
        }),
      });

      const result = await response.json();
      
      if (response.ok) {
        alert('Report saved successfully!');
        setReportName('');
        loadSavedReports();
      } else {
        alert(`Error saving report: ${result.detail}`);
      }
    } catch (error) {
      console.error('Save error:', error);
      alert('Error saving report');
    } finally {
      setLoading(false);
    }
  };

  const downloadReport = async (reportId, reportName) => {
    try {
      const response = await fetch(`${API_BASE_URL}/download-report/${reportId}`);
      
      if (response.ok) {
        const blob = await response.blob();
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `${reportName}.pdf`;
        document.body.appendChild(a);
        a.click();
        window.URL.revokeObjectURL(url);
        document.body.removeChild(a);
      } else {
        alert('Error downloading report');
      }
    } catch (error) {
      console.error('Download error:', error);
      alert('Error downloading report');
    }
  };

  const deleteReport = async (reportId) => {
    if (!confirm('Are you sure you want to delete this report?')) return;

    try {
      const response = await fetch(`${API_BASE_URL}/reports/${reportId}`, {
        method: 'DELETE',
      });

      if (response.ok) {
        alert('Report deleted successfully');
        loadSavedReports();
      } else {
        alert('Error deleting report');
      }
    } catch (error) {
      console.error('Delete error:', error);
      alert('Error deleting report');
    }
  };

  const COLORS = ['#8884d8', '#82ca9d', '#ffc658', '#ff7300', '#00ff00', '#ff00ff'];

  const renderChart = () => {
    if (!chartData.length) return null;

    switch (chartType) {
      case 'line':
        return (
          <ResponsiveContainer width="100%" height={300}>
            <LineChart data={chartData}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="name" />
              <YAxis />
              <Tooltip />
              <Legend />
              <Line type="monotone" dataKey="value" stroke="#8884d8" strokeWidth={2} />
            </LineChart>
          </ResponsiveContainer>
        );
      case 'pie':
        return (
          <ResponsiveContainer width="100%" height={300}>
            <RechartsPieChart>
              <Tooltip />
              <Legend />
              <RechartsPieChart dataKey="value" data={chartData} cx="50%" cy="50%" outerRadius={80} fill="#8884d8">
                {chartData.map((entry, index) => (
                  <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                ))}
              </RechartsPieChart>
            </RechartsPieChart>
          </ResponsiveContainer>
        );
      default: // bar
        return (
          <ResponsiveContainer width="100%" height={300}>
            <BarChart data={chartData}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="name" />
              <YAxis />
              <Tooltip />
              <Legend />
              <Bar dataKey="value" fill="#8884d8" />
            </BarChart>
          </ResponsiveContainer>
        );
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 p-4">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="text-center mb-8">
          <h1 className="text-4xl font-bold text-gray-800 mb-2 flex items-center justify-center gap-3">
            <BarChart3 className="text-blue-600" />
            Gerador de Relatórios
          </h1>
          <p className="text-gray-600">Transforme seus dados em insights visuais poderosos</p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Upload Section */}
          <div className="bg-white rounded-xl shadow-lg p-6">
            <h2 className="text-xl font-semibold mb-4 flex items-center gap-2">
              <Upload className="text-blue-600" />
              Upload de Dados
            </h2>
            
            <div className="border-2 border-dashed border-gray-300 rounded-lg p-6 text-center hover:border-blue-400 transition-colors">
              <input
                type="file"
                accept=".csv"
                onChange={handleFileUpload}
                className="hidden"
                id="file-upload"
                disabled={loading}
              />
              <label htmlFor="file-upload" className="cursor-pointer">
                <FileText className="mx-auto h-12 w-12 text-gray-400 mb-2" />
                <p className="text-gray-600">Clique para enviar um arquivo CSV</p>
                <p className="text-sm text-gray-400">Máximo 10MB</p>
              </label>
            </div>

            {loading && (
              <div className="mt-4 p-3 bg-blue-50 border border-blue-200 rounded-lg flex items-center gap-2">
                <Loader2 className="h-4 w-4 animate-spin text-blue-600" />
                <p className="text-blue-700 text-sm">Processando arquivo...</p>
              </div>
            )}

            {data.length > 0 && !loading && (
              <div className="mt-4 p-3 bg-green-50 border border-green-200 rounded-lg">
                <p className="text-green-700 text-sm">
                  ✅ Arquivo carregado: {data.length} registros
                </p>
              </div>
            )}
          </div>

          {/* Chart Configuration */}
          <div className="bg-white rounded-xl shadow-lg p-6">
            <h2 className="text-xl font-semibold mb-4 flex items-center gap-2">
              <TrendingUp className="text-green-600" />
              Configuração
            </h2>
            
            {columns.length > 0 && (
              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium mb-2">Eixo X (Categorias)</label>
                  <select 
                    value={selectedColumns.x}
                    onChange={(e) => setSelectedColumns({...selectedColumns, x: e.target.value})}
                    className="w-full p-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                    disabled={loading}
                  >
                    <option value="">Selecione uma coluna</option>
                    {columns.map(col => (
                      <option key={col} value={col}>{col}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium mb-2">Eixo Y (Valores)</label>
                  <select
                    value={selectedColumns.y}
                    onChange={(e) => setSelectedColumns({...selectedColumns, y: e.target.value})}
                    className="w-full p-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                    disabled={loading}
                  >
                    <option value="">Selecione uma coluna</option>
                    {columns.map(col => (
                      <option key={col} value={col}>{col}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium mb-2">Tipo de Gráfico</label>
                  <div className="grid grid-cols-3 gap-2">
                    {[
                      { type: 'bar', icon: BarChart3, label: 'Barras' },
                      { type: 'line', icon: TrendingUp, label: 'Linha' },
                      { type: 'pie', icon: PieChart, label: 'Pizza' }
                    ].map(({ type, icon: Icon, label }) => (
                      <button
                        key={type}
                        onClick={() => setChartType(type)}
                        disabled={loading}
                        className={`p-2 border rounded-lg flex flex-col items-center gap-1 text-xs transition-colors disabled:opacity-50 ${
                          chartType === type 
                            ? 'border-blue-500 bg-blue-50 text-blue-700' 
                            : 'border-gray-300 hover:border-gray-400'
                        }`}
                      >
                        <Icon size={16} />
                        {label}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Saved Reports */}
          <div className="bg-white rounded-xl shadow-lg p-6">
            <h2 className="text-xl font-semibold mb-4 flex items-center gap-2">
              <FileText className="text-purple-600" />
              Relatórios Salvos
            </h2>
            
            {savedReports.length === 0 ? (
              <p className="text-gray-500 text-center py-4">Nenhum relatório salvo ainda</p>
            ) : (
              <div className="space-y-2 max-h-64 overflow-y-auto">
                {savedReports.map(report => (
                  <div key={report.id} className="p-3 border border-gray-200 rounded-lg">
                    <h4 className="font-medium text-sm">{report.name}</h4>
                    <p className="text-xs text-gray-500">{new Date(report.created_at).toLocaleDateString()}</p>
                    <p className="text-xs text-gray-400 mt-1">
                      {report.chart_type} - {report.x_column} vs {report.y_column}
                    </p>
                    <div className="flex gap-1 mt-2">
                      <button 
                        onClick={() => downloadReport(report.id, report.name)}
                        className="p-1 text-green-600 hover:bg-green-50 rounded"
                        title="Download PDF"
                      >
                        <Download size={14} />
                      </button>
                      <button 
                        onClick={() => deleteReport(report.id)}
                        className="p-1 text-red-600 hover:bg-red-50 rounded"
                        title="Delete Report"
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Chart Display */}
        {chartData.length > 0 && (
          <div className="mt-6 bg-white rounded-xl shadow-lg p-6">
            <div className="flex justify-between items-center mb-4">
              <h2 className="text-xl font-semibold">Visualização do Relatório</h2>
              <div className="flex gap-2">
                <input
                  type="text"
                  placeholder="Nome do relatório"
                  value={reportName}
                  onChange={(e) => setReportName(e.target.value)}
                  className="px-3 py-2 border border-gray-300 rounded-lg text-sm"
                  disabled={loading}
                />
                <button
                  onClick={saveReport}
                  disabled={!reportName.trim() || loading}
                  className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2 text-sm"
                >
                  {loading ? <Loader2 size={16} className="animate-spin" /> : <Plus size={16} />}
                  {loading ? 'Salvando...' : 'Salvar'}
                </button>
              </div>
            </div>
            
            <div className="border border-gray-200 rounded-lg p-4">
              {renderChart()}
            </div>
            
            {/* Chart Summary */}
            <div className="mt-4 grid grid-cols-2 md:grid-cols-4 gap-4 text-center">
              <div className="p-3 bg-blue-50 rounded-lg">
                <p className="text-sm text-gray-600">Total de Pontos</p>
                <p className="text-lg font-semibold text-blue-600">{statistics?.total_points || 0}</p>
              </div>
              <div className="p-3 bg-green-50 rounded-lg">
                <p className="text-sm text-gray-600">Valor Máximo</p>
                <p className="text-lg font-semibold text-green-600">
                  {statistics?.max_value?.toLocaleString() || 0}
                </p>
              </div>
              <div className="p-3 bg-yellow-50 rounded-lg">
                <p className="text-sm text-gray-600">Valor Mínimo</p>
                <p className="text-lg font-semibold text-yellow-600">
                  {statistics?.min_value?.toLocaleString() || 0}
                </p>
              </div>
              <div className="p-3 bg-purple-50 rounded-lg">
                <p className="text-sm text-gray-600">Média</p>
                <p className="text-lg font-semibold text-purple-600">
                  {statistics?.avg_value?.toFixed(1) || 0}
                </p>
              </div>
            </div>

            {/* Python Generated Chart Preview */}
            {chartImage && (
              <div className="mt-6 border-t pt-4">
                <h3 className="text-lg font-semibold mb-3">Preview do PDF (gerado pelo Python)</h3>
                <div className="border border-gray-200 rounded-lg p-4 bg-gray-50">
                  <img 
                    src={`data:image/png;base64,${chartImage}`} 
                    alt="Generated Chart"
                    className="max-w-full h-auto mx-auto"
                  />
                </div>
              </div>
            )}
          </div>
        )}

        {/* Getting Started */}
        {data.length === 0 && (
          <div className="mt-6 bg-white rounded-xl shadow-lg p-6 text-center">
            <h3 className="text-lg font-semibold mb-2">Como começar</h3>
            <p className="text-gray-600 mb-4">Siga estes passos para criar seu primeiro relatório:</p>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-left">
              <div className="p-4 border border-gray-200 rounded-lg">
                <div className="flex items-center gap-2 mb-2">
                  <span className="w-6 h-6 bg-blue-600 text-white rounded-full flex items-center justify-center text-sm">1</span>
                  <h4 className="font-medium">Upload do CSV</h4>
                </div>
                <p className="text-sm text-gray-600">Faça upload de um arquivo CSV com seus dados</p>
              </div>
              <div className="p-4 border border-gray-200 rounded-lg">
                <div className="flex items-center gap-2 mb-2">
                  <span className="w-6 h-6 bg-green-600 text-white rounded-full flex items-center justify-center text-sm">2</span>
                  <h4 className="font-medium">Configure</h4>
                </div>
                <p className="text-sm text-gray-600">Selecione as colunas e tipo de gráfico desejado</p>
              </div>
              <div className="p-4 border border-gray-200 rounded-lg">
                <div className="flex items-center gap-2 mb-2">
                  <span className="w-6 h-6 bg-purple-600 text-white rounded-full flex items-center justify-center text-sm">3</span>
                  <h4 className="font-medium">Visualize</h4>
                </div>
                <p className="text-sm text-gray-600">Veja seu relatório e salve para usar depois</p>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default ReportGenerator;