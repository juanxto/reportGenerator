"use client"
import React, { useState, useEffect } from 'react';
import { Upload, FileText, BarChart3, PieChart, TrendingUp, Download, Eye, Plus, Loader2, Trash2, AlertCircle, Moon, Sun } from 'lucide-react';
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
  const [error, setError] = useState('');

  // 🌙 Tema Escuro
  const [darkMode, setDarkMode] = useState(false);

  useEffect(() => {
    if (darkMode) {
      document.documentElement.classList.add("dark");
    } else {
      document.documentElement.classList.remove("dark");
    }
  }, [darkMode]);

  useEffect(() => {
    loadSavedReports();
  }, []);


  // Load saved reports on component mount
  useEffect(() => {
    loadSavedReports();
  }, []);

  // Update chart when selection changes
  useEffect(() => {
    if (selectedColumns.x && selectedColumns.y && data.length > 0) {
      // Reset error when starting new chart generation
      setError('');
      
      // Check for same column selection
      if (selectedColumns.x === selectedColumns.y) {
        setError('⚠️ Não é possível usar a mesma coluna para X e Y. Por favor, selecione colunas diferentes.');
        setChartData([]);
        setStatistics(null);
        setChartImage('');
        return;
      }
      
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
    setError('');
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
        setError('');
      } else {
        setError(`Erro no upload: ${result.message}`);
      }
    } catch (error) {
      console.error('Upload error:', error);
      setError('Erro ao fazer upload do arquivo');
    } finally {
      setLoading(false);
    }
  };

  const handleColumnChange = (axis, value) => {
    const newColumns = { ...selectedColumns, [axis]: value };
    
    // Check if user is trying to select the same column for both axes
    if (newColumns.x && newColumns.y && newColumns.x === newColumns.y) {
      setError('⚠️ Não é possível usar a mesma coluna para X e Y. Por favor, selecione colunas diferentes.');
      // Don't update the state that would cause the crash
      return;
    }
    
    setError(''); // Clear error if columns are different
    setSelectedColumns(newColumns);
  };

  const generateChart = async () => {
    if (!selectedColumns.x || !selectedColumns.y || !data.length) return;
    
    // Additional safety check
    if (selectedColumns.x === selectedColumns.y) {
      setError('⚠️ Não é possível usar a mesma coluna para X e Y. Por favor, selecione colunas diferentes.');
      return;
    }

    setLoading(true);
    setError('');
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
          title: reportName || `${selectedColumns.y} por ${selectedColumns.x}`
        }),
      });

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      const result = await response.json();
      setChartData(result.chart_data || []);
      setStatistics(result.statistics || null);
      setChartImage(result.chart_image || '');
    } catch (error) {
      console.error('Chart generation error:', error);
      setError('Erro ao gerar gráfico. Verifique se os dados estão corretos.');
      setChartData([]);
      setStatistics(null);
      setChartImage('');
    } finally {
      setLoading(false);
    }
  };

  const saveReport = async () => {
    if (!reportName.trim() || !chartData.length) {
      setError('Por favor, insira um nome para o relatório e gere um gráfico primeiro');
      return;
    }
    
    if (selectedColumns.x === selectedColumns.y) {
      setError('Não é possível salvar relatório com colunas X e Y iguais');
      return;
    }
    
    setLoading(true);
    setError('');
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
        alert('Relatório salvo com sucesso!');
        setReportName('');
        loadSavedReports();
      } else {
        setError(`Erro ao salvar relatório: ${result.detail}`);
      }
    } catch (error) {
      console.error('Save error:', error);
      setError('Erro ao salvar relatório');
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
        setError('Erro ao fazer download do relatório');
      }
    } catch (error) {
      console.error('Download error:', error);
      setError('Erro ao fazer download do relatório');
    }
  };

  const deleteReport = async (reportId) => {
    if (!confirm('Tem certeza que deseja deletar este relatório?')) return;

    try {
      const response = await fetch(`${API_BASE_URL}/reports/${reportId}`, {
        method: 'DELETE',
      });

      if (response.ok) {
        alert('Relatório deletado com sucesso');
        loadSavedReports();
      } else {
        setError('Erro ao deletar relatório');
      }
    } catch (error) {
      console.error('Delete error:', error);
      setError('Erro ao deletar relatório');
    }
  };

  const COLORS = ['#6366f1', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6', '#06b6d4'];

  const renderChart = () => {
    if (!chartData.length) return null;

    switch (chartType) {
      case 'line':
        return (
          <ResponsiveContainer width="100%" height={300}>
            <LineChart data={chartData}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
              <XAxis dataKey="name" tick={{ fill: '#374151' }} />
              <YAxis tick={{ fill: '#374151' }} />
              <Tooltip 
                contentStyle={{ 
                  backgroundColor: '#1f2937', 
                  border: 'none', 
                  borderRadius: '8px',
                  color: '#ffffff'
                }} 
              />
              <Legend />
              <Line type="monotone" dataKey="value" stroke="#6366f1" strokeWidth={3} dot={{ fill: '#6366f1', strokeWidth: 2 }} />
            </LineChart>
          </ResponsiveContainer>
        );
      case 'pie':
        return (
          <ResponsiveContainer width="100%" height={300}>
            <RechartsPieChart>
              <Tooltip 
                contentStyle={{ 
                  backgroundColor: '#1f2937', 
                  border: 'none', 
                  borderRadius: '8px',
                  color: '#ffffff'
                }} 
              />
              <Legend />
              <RechartsPieChart dataKey="value" data={chartData} cx="50%" cy="50%" outerRadius={80} fill="#6366f1">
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
              <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
              <XAxis dataKey="name" tick={{ fill: '#374151' }} />
              <YAxis tick={{ fill: '#374151' }} />
              <Tooltip 
                contentStyle={{ 
                  backgroundColor: '#1f2937', 
                  border: 'none', 
                  borderRadius: '8px',
                  color: '#ffffff'
                }} 
              />
              <Legend />
              <Bar dataKey="value" fill="#6366f1" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        );
    }
  };

  return (
    <div className={`min-h-screen p-4 transition-colors duration-500 
      ${darkMode 
        ? 'bg-gradient-to-br from-gray-900 via-gray-800 to-black text-white' 
        : 'bg-gradient-to-br from-slate-50 via-blue-50 to-indigo-100 text-black'
      }`}
    >
      <div className="max-w-7xl mx-auto">
        
        {/* Header + Botão Modo Escuro */}
        <div className="flex items-center justify-between mb-8">
          <div className="text-center flex-1">
            <h1 className="text-4xl font-bold mb-2 flex items-center justify-center gap-3">
              <BarChart3 className="text-indigo-500" />
              Report Manager
            </h1>
            <p className="text-lg opacity-80">Transforme seus dados em insights visuais poderosos</p>
          </div>
          <button
            onClick={() => setDarkMode(!darkMode)}
            className={`p-3 rounded-full shadow-lg transition-all duration-300
              ${darkMode 
                ? 'bg-yellow-400 hover:bg-yellow-300 text-black' 
                : 'bg-gray-900 hover:bg-gray-700 text-white'
              }`}
            title="Alternar modo"
          >
            {darkMode ? <Sun size={20} /> : <Moon size={20} />}
          </button>
        </div>

        {/* Error Alert */}
        {error && (
          <div className="mb-6 p-4 bg-red-50 border border-red-200 rounded-xl flex items-start gap-3">
            <AlertCircle className="h-5 w-5 text-red-600 mt-0.5 flex-shrink-0" />
            <div>
              <p className="text-red-800 font-medium">{error}</p>
            </div>
            <button
              onClick={() => setError('')}
              className="ml-auto text-red-600 hover:text-red-800"
            >
              ✕
            </button>
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Upload Section */}
          <div className="bg-white/80 backdrop-blur-sm rounded-2xl shadow-xl border border-white/50 p-6 hover:shadow-2xl transition-all duration-300">
            <h2 className="text-xl font-semibold mb-4 flex items-center gap-2 text-slate-800">
              <Upload className="text-indigo-600" />
              Upload de Dados
            </h2>
            
            <div className="border-2 border-dashed border-indigo-200 rounded-xl p-6 text-center hover:border-indigo-400 hover:bg-indigo-50/50 transition-all duration-300">
              <input
                type="file"
                accept=".csv"
                onChange={handleFileUpload}
                className="hidden"
                id="file-upload"
                disabled={loading}
              />
              <label htmlFor="file-upload" className="cursor-pointer">
                <FileText className="mx-auto h-12 w-12 text-indigo-400 mb-2" />
                <p className="text-slate-700 font-medium">Clique para enviar um arquivo CSV</p>
                <p className="text-sm text-slate-500">Máximo 10MB</p>
              </label>
            </div>

            {loading && (
              <div className="mt-4 p-4 bg-indigo-50 border border-indigo-200 rounded-xl flex items-center gap-3">
                <Loader2 className="h-5 w-5 animate-spin text-indigo-600" />
                <p className="text-indigo-700 font-medium">Processando arquivo...</p>
              </div>
            )}

            {data.length > 0 && !loading && (
              <div className="mt-4 p-4 bg-emerald-50 border border-emerald-200 rounded-xl">
                <p className="text-emerald-700 font-medium">
                  ✅ Arquivo carregado: {data.length} registros
                </p>
              </div>
            )}
          </div>

          {/* Chart Configuration */}
          <div className="bg-white/80 backdrop-blur-sm rounded-2xl shadow-xl border border-white/50 p-6 hover:shadow-2xl transition-all duration-300">
            <h2 className="text-xl font-semibold mb-4 flex items-center gap-2 text-slate-800">
              <TrendingUp className="text-emerald-600" />
              Configuração
            </h2>
            
            {columns.length > 0 && (
              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-semibold mb-2 text-slate-700">Eixo X (Categorias)</label>
                  <select 
                    value={selectedColumns.x}
                    onChange={(e) => handleColumnChange('x', e.target.value)}
                    className={`w-full p-3 border rounded-xl focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 bg-white text-slate-800 font-medium transition-all duration-200 ${
                      selectedColumns.x === selectedColumns.y && selectedColumns.x ? 'border-red-300' : 'border-slate-300'
                    }`}
                    disabled={loading}
                  >
                    <option value="">Selecione uma coluna</option>
                    {columns.map(col => (
                      <option key={col} value={col}>{col}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-semibold mb-2 text-slate-700">Eixo Y (Valores)</label>
                  <select
                    value={selectedColumns.y}
                    onChange={(e) => handleColumnChange('y', e.target.value)}
                    className={`w-full p-3 border rounded-xl focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 bg-white text-slate-800 font-medium transition-all duration-200 ${
                      selectedColumns.x === selectedColumns.y && selectedColumns.y ? 'border-red-300' : 'border-slate-300'
                    }`}
                    disabled={loading}
                  >
                    <option value="">Selecione uma coluna</option>
                    {columns.map(col => (
                      <option key={col} value={col}>{col}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-semibold mb-2 text-slate-700">Tipo de Gráfico</label>
                  <div className="grid grid-cols-3 gap-2">
                    {[
                      { type: 'bar', icon: BarChart3, label: 'Barras', color: 'indigo' },
                      { type: 'line', icon: TrendingUp, label: 'Linha', color: 'emerald' },
                      { type: 'pie', icon: PieChart, label: 'Pizza', color: 'amber' }
                    ].map(({ type, icon: Icon, label, color }) => (
                      <button
                        key={type}
                        onClick={() => setChartType(type)}
                        disabled={loading}
                        className={`p-3 border-2 rounded-xl flex flex-col items-center gap-2 text-xs font-semibold transition-all duration-300 disabled:opacity-50 ${
                          chartType === type 
                            ? `border-${color}-500 bg-${color}-50 text-${color}-700 shadow-lg transform scale-105` 
                            : 'border-slate-200 hover:border-slate-300 text-slate-600 hover:bg-slate-50'
                        }`}
                      >
                        <Icon size={18} />
                        {label}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Saved Reports */}
          <div className="bg-white/80 backdrop-blur-sm rounded-2xl shadow-xl border border-white/50 p-6 hover:shadow-2xl transition-all duration-300">
            <h2 className="text-xl font-semibold mb-4 flex items-center gap-2 text-slate-800">
              <FileText className="text-purple-600" />
              Relatórios Salvos
            </h2>
            
            {savedReports.length === 0 ? (
              <div className="text-center py-8">
                <FileText className="mx-auto h-12 w-12 text-slate-300 mb-3" />
                <p className="text-slate-500 font-medium">Nenhum relatório salvo ainda</p>
              </div>
            ) : (
              <div className="space-y-3 max-h-64 overflow-y-auto custom-scrollbar">
                {savedReports.map(report => (
                  <div key={report.id} className="p-4 border border-slate-200 rounded-xl bg-gradient-to-r from-white to-slate-50 hover:shadow-md transition-all duration-200">
                    <h4 className="font-semibold text-slate-800">{report.name}</h4>
                    <p className="text-sm text-slate-500 mt-1">{new Date(report.created_at).toLocaleDateString('pt-BR')}</p>
                    <p className="text-xs text-slate-400 mt-1 bg-slate-100 rounded-md px-2 py-1 inline-block">
                      {report.chart_type} • {report.x_column} vs {report.y_column}
                    </p>
                    <div className="flex gap-2 mt-3">
                      <button 
                        onClick={() => downloadReport(report.id, report.name)}
                        className="p-2 text-emerald-600 hover:bg-emerald-50 rounded-lg transition-colors duration-200 flex-1 flex items-center justify-center gap-1"
                        title="Download PDF"
                      >
                        <Download size={14} />
                        <span className="text-xs font-medium">PDF</span>
                      </button>
                      <button 
                        onClick={() => deleteReport(report.id)}
                        className="p-2 text-red-600 hover:bg-red-50 rounded-lg transition-colors duration-200"
                        title="Deletar Relatório"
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
        {chartData.length > 0 && !error && (
          <div className="mt-8 bg-white/80 backdrop-blur-sm rounded-2xl shadow-xl border border-white/50 p-6 hover:shadow-2xl transition-all duration-300">
            <div className="flex flex-col md:flex-row md:justify-between md:items-center mb-6 gap-4">
              <h2 className="text-2xl font-bold text-slate-800">Visualização do Relatório</h2>
              <div className="flex gap-3">
                <input
                  type="text"
                  placeholder="Nome do relatório"
                  value={reportName}
                  onChange={(e) => setReportName(e.target.value)}
                  className="px-4 py-3 border border-slate-300 rounded-xl text-sm text-black font-medium focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 bg-white min-w-[200px]"
                  disabled={loading}
                />
                <button
                  onClick={saveReport}
                  disabled={!reportName.trim() || loading || selectedColumns.x === selectedColumns.y}
                  className="px-6 py-3 bg-gradient-to-r from-indigo-600 to-purple-600 text-white rounded-xl hover:from-indigo-700 hover:to-purple-700 disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2 text-sm font-semibold shadow-lg hover:shadow-xl transition-all duration-300"
                >
                  {loading ? <Loader2 size={16} className="animate-spin" /> : <Plus size={16} />}
                  {loading ? 'Salvando...' : 'Salvar'}
                </button>
              </div>
            </div>
            
            <div className="border border-slate-200 rounded-2xl p-6 bg-white shadow-inner">
              {renderChart()}
            </div>
            
            {/* Chart Summary */}
            <div className="mt-6 grid grid-cols-2 md:grid-cols-4 gap-4 text-center">
              <div className="p-4 bg-gradient-to-br from-indigo-50 to-indigo-100 rounded-xl border border-indigo-200 hover:shadow-md transition-all duration-300">
                <p className="text-sm font-medium text-slate-600 mb-1">Total de Pontos</p>
                <p className="text-2xl font-bold text-indigo-600">{statistics?.total_points || 0}</p>
              </div>
              <div className="p-4 bg-gradient-to-br from-emerald-50 to-emerald-100 rounded-xl border border-emerald-200 hover:shadow-md transition-all duration-300">
                <p className="text-sm font-medium text-slate-600 mb-1">Valor Máximo</p>
                <p className="text-2xl font-bold text-emerald-600">
                  {statistics?.max_value?.toLocaleString('pt-BR') || 0}
                </p>
              </div>
              <div className="p-4 bg-gradient-to-br from-amber-50 to-amber-100 rounded-xl border border-amber-200 hover:shadow-md transition-all duration-300">
                <p className="text-sm font-medium text-slate-600 mb-1">Valor Mínimo</p>
                <p className="text-2xl font-bold text-amber-600">
                  {statistics?.min_value?.toLocaleString('pt-BR') || 0}
                </p>
              </div>
              <div className="p-4 bg-gradient-to-br from-purple-50 to-purple-100 rounded-xl border border-purple-200 hover:shadow-md transition-all duration-300">
                <p className="text-sm font-medium text-slate-600 mb-1">Média</p>
                <p className="text-2xl font-bold text-purple-600">
                  {statistics?.avg_value?.toFixed(1) || 0}
                </p>
              </div>
            </div>

            {/* Python Generated Chart Preview */}
            {chartImage && (
              <div className="mt-8 border-t border-slate-200 pt-6">
                <h3 className="text-xl font-bold mb-4 text-slate-800">Preview do PDF (gerado pelo Python)</h3>
                <div className="border border-slate-200 rounded-2xl p-6 bg-gradient-to-br from-slate-50 to-white">
                  <img 
                    src={`data:image/png;base64,${chartImage}`} 
                    alt="Generated Chart"
                    className="max-w-full h-auto mx-auto rounded-lg shadow-lg"
                  />
                </div>
              </div>
            )}
          </div>
        )}

        {/* Getting Started */}
        {data.length === 0 && (
          <div className="mt-8 bg-white/80 backdrop-blur-sm rounded-2xl shadow-xl border border-white/50 p-8 text-center hover:shadow-2xl transition-all duration-300">
            <h3 className="text-2xl font-bold mb-4 text-slate-800">Como começar</h3>
            <p className="text-slate-600 mb-8 text-lg">Siga estes passos para criar seu primeiro relatório:</p>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 text-left">
              <div className="p-6 border border-slate-200 rounded-2xl bg-gradient-to-br from-indigo-50 to-white hover:shadow-lg transition-all duration-300">
                <div className="flex items-center gap-3 mb-4">
                  <span className="w-8 h-8 bg-gradient-to-r from-indigo-600 to-purple-600 text-white rounded-full flex items-center justify-center text-sm font-bold">1</span>
                  <h4 className="font-bold text-slate-800">Upload do CSV</h4>
                </div>
                <p className="text-slate-600">Faça upload de um arquivo CSV com seus dados</p>
              </div>
              <div className="p-6 border border-slate-200 rounded-2xl bg-gradient-to-br from-emerald-50 to-white hover:shadow-lg transition-all duration-300">
                <div className="flex items-center gap-3 mb-4">
                  <span className="w-8 h-8 bg-gradient-to-r from-emerald-600 to-teal-600 text-white rounded-full flex items-center justify-center text-sm font-bold">2</span>
                  <h4 className="font-bold text-slate-800">Configure</h4>
                </div>
                <p className="text-slate-600">Selecione as colunas e tipo de gráfico desejado</p>
              </div>
              <div className="p-6 border border-slate-200 rounded-2xl bg-gradient-to-br from-purple-50 to-white hover:shadow-lg transition-all duration-300">
                <div className="flex items-center gap-3 mb-4">
                  <span className="w-8 h-8 bg-gradient-to-r from-purple-600 to-pink-600 text-white rounded-full flex items-center justify-center text-sm font-bold">3</span>
                  <h4 className="font-bold text-slate-800">Visualize</h4>
                </div>
                <p className="text-slate-600">Veja seu relatório e salve para usar depois</p>
              </div>
            </div>
          </div>
        )}
      </div>
      
      <style jsx>{`
        .custom-scrollbar::-webkit-scrollbar {
          width: 6px;
        }
        .custom-scrollbar::-webkit-scrollbar-track {
          background: #f1f5f9;
          border-radius: 10px;
        }
        .custom-scrollbar::-webkit-scrollbar-thumb {
          background: #cbd5e1;
          border-radius: 10px;
        }
        .custom-scrollbar::-webkit-scrollbar-thumb:hover {
          background: #94a3b8;
        }
      `}</style>
    </div>
  );
};

export default ReportGenerator;