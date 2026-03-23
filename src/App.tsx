import { useState, useEffect, useMemo } from 'react';
import { SpeedInsights } from '@vercel/speed-insights/react';
import { vagasIniciais, Vaga, VagaCategoria } from './data/vagas';

const STATUS_OPTIONS = [
  '',
  'Liguei',
  'Enviei CV',
  'Aguardando',
  'Não rolou',
  'Marcado entrevista',
  'Entrevista feita',
  'Aprovado',
  'Recusado',
];

const statusColors: Record<string, string> = {
  '': 'bg-gray-100 text-gray-400',
  'Liguei': 'bg-blue-100 text-blue-700',
  'Enviei CV': 'bg-indigo-100 text-indigo-700',
  'Aguardando': 'bg-yellow-100 text-yellow-700',
  'Não rolou': 'bg-red-100 text-red-600',
  'Marcado entrevista': 'bg-emerald-100 text-emerald-700',
  'Entrevista feita': 'bg-teal-100 text-teal-700',
  'Aprovado': 'bg-green-200 text-green-800',
  'Recusado': 'bg-red-200 text-red-800',
};

const STORAGE_KEY = 'vagas_enfermagem_sjp_v2';

function loadVagas(): Vaga[] {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved) {
      const parsed = JSON.parse(saved) as Vaga[];
      const savedIds = new Set(parsed.map((v) => v.id));
      const newVagas = vagasIniciais.filter((v) => !savedIds.has(v.id));
      return [...parsed, ...newVagas];
    }
  } catch {
    // ignore
  }
  return vagasIniciais;
}

function saveVagas(vagas: Vaga[]) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(vagas));
}

const categoriaLabels: Record<VagaCategoria, string> = {
  efetivas: '🏥 1. Vagas Efetivas (Enfermeiro / Técnico / Auxiliar)',
  estagios: '📚 2. Vagas de Estágio',
  outras: '🏠 3. Outras (Home Care, PSS, Consultor etc.)',
};

const categoriaOrder: VagaCategoria[] = ['efetivas', 'estagios', 'outras'];

export default function App() {
  const [vagas, setVagas] = useState<Vaga[]>(loadVagas);
  const [search, setSearch] = useState('');
  const [filterCategoria, setFilterCategoria] = useState<VagaCategoria | 'todas'>('todas');
  const [filterStatus, setFilterStatus] = useState<string>('todas');
  const [editingId, setEditingId] = useState<number | null>(null);
  const [customStatus, setCustomStatus] = useState('');
  const [showAddForm, setShowAddForm] = useState(false);
  const [expandedId, setExpandedId] = useState<number | null>(null);

  const [newVaga, setNewVaga] = useState<Partial<Vaga>>({
    funcao: '',
    empresa: '',
    cidadeBairro: '',
    endereco: '',
    telefoneEmail: '',
    contato: '',
    link: '',
    tipo: 'Efetivo CLT',
    salario: '',
    status: '',
    categoria: 'efetivas',
    fonte: '',
  });

  useEffect(() => {
    saveVagas(vagas);
  }, [vagas]);

  const updateStatus = (id: number, newStatus: string) => {
    setVagas((prev) =>
      prev.map((v) => (v.id === id ? { ...v, status: newStatus } : v))
    );
    setEditingId(null);
    setCustomStatus('');
  };

  const deleteVaga = (id: number) => {
    if (confirm('Tem certeza que deseja remover esta vaga?')) {
      setVagas((prev) => prev.filter((v) => v.id !== id));
    }
  };

  const addVaga = () => {
    const maxId = vagas.reduce((max, v) => Math.max(max, v.id), 0);
    const vaga: Vaga = {
      id: maxId + 1,
      funcao: newVaga.funcao || 'Não informado',
      empresa: newVaga.empresa || 'Não informado',
      cidadeBairro: newVaga.cidadeBairro || 'Não informado',
      endereco: newVaga.endereco || '',
      telefoneEmail: newVaga.telefoneEmail || '',
      contato: newVaga.contato || '',
      link: newVaga.link || '',
      tipo: newVaga.tipo || 'Efetivo CLT',
      salario: newVaga.salario || 'Não informado',
      status: '',
      categoria: (newVaga.categoria as VagaCategoria) || 'efetivas',
      fonte: newVaga.fonte || 'Manual',
    };
    setVagas((prev) => [...prev, vaga]);
    setNewVaga({
      funcao: '',
      empresa: '',
      cidadeBairro: '',
      endereco: '',
      telefoneEmail: '',
      contato: '',
      link: '',
      tipo: 'Efetivo CLT',
      salario: '',
      status: '',
      categoria: 'efetivas',
      fonte: '',
    });
    setShowAddForm(false);
  };

  const resetAllStatus = () => {
    if (confirm('Resetar todos os status para vazio?')) {
      setVagas((prev) => prev.map((v) => ({ ...v, status: '' })));
    }
  };

  const filteredVagas = useMemo(() => {
    return vagas.filter((v) => {
      const q = search.toLowerCase();
      const matchSearch =
        search === '' ||
        v.funcao.toLowerCase().includes(q) ||
        v.empresa.toLowerCase().includes(q) ||
        v.cidadeBairro.toLowerCase().includes(q) ||
        v.tipo.toLowerCase().includes(q) ||
        v.endereco.toLowerCase().includes(q) ||
        v.telefoneEmail.toLowerCase().includes(q);
      const matchCategoria =
        filterCategoria === 'todas' || v.categoria === filterCategoria;
      const matchStatus =
        filterStatus === 'todas' || v.status === filterStatus || (filterStatus === '' && v.status === '');
      return matchSearch && matchCategoria && matchStatus;
    });
  }, [vagas, search, filterCategoria, filterStatus]);

  const stats = useMemo(() => {
    const total = vagas.length;
    const comStatus = vagas.filter((v) => v.status !== '').length;
    const enviei = vagas.filter((v) => v.status === 'Enviei CV').length;
    const entrevistas = vagas.filter(
      (v) => v.status === 'Marcado entrevista' || v.status === 'Entrevista feita'
    ).length;
    const aprovados = vagas.filter((v) => v.status === 'Aprovado').length;
    return { total, comStatus, enviei, entrevistas, aprovados };
  }, [vagas]);

  const proximityIcon = (cidade: string) => {
    if (cidade.toLowerCase().includes('são josé dos pinhais') || cidade.toLowerCase().includes('sjp')) {
      return <span className="w-2.5 h-2.5 bg-green-500 rounded-full inline-block flex-shrink-0" title="SJP - Perto"></span>;
    }
    if (cidade.toLowerCase().includes('pinhais')) {
      return <span className="w-2.5 h-2.5 bg-yellow-500 rounded-full inline-block flex-shrink-0" title="Pinhais"></span>;
    }
    if (cidade.toLowerCase().includes('fazenda rio grande')) {
      return <span className="w-2.5 h-2.5 bg-orange-400 rounded-full inline-block flex-shrink-0" title="Faz. Rio Grande"></span>;
    }
    return <span className="w-2.5 h-2.5 bg-blue-400 rounded-full inline-block flex-shrink-0" title="Curitiba/Região"></span>;
  };

  const renderTable = (categoria: VagaCategoria) => {
    const vagasCategoria = filteredVagas.filter((v) => v.categoria === categoria);
    if (vagasCategoria.length === 0) return null;

    return (
      <div key={categoria} className="mb-10">
        <h2 className="text-xl md:text-2xl font-bold mb-4 text-white bg-gradient-to-r from-blue-700 to-blue-500 px-4 py-3 rounded-lg shadow">
          {categoriaLabels[categoria]}
          <span className="text-sm font-normal ml-2 opacity-80">
            ({vagasCategoria.length} vaga{vagasCategoria.length > 1 ? 's' : ''})
          </span>
        </h2>
        <div className="overflow-x-auto rounded-xl shadow-lg border border-gray-200">
          <table className="w-full text-sm border-collapse">
            <thead>
               <tr className="bg-gray-800 text-white">
                 <th className="px-2 py-3 text-center whitespace-nowrap border-r border-gray-700 w-10">Nº</th>
                 <th className="px-2 py-3 text-left whitespace-nowrap border-r border-gray-700 min-w-[170px]">Função</th>
                 <th className="px-2 py-3 text-left whitespace-nowrap border-r border-gray-700 min-w-[220px]">🏢 Empresa + 📞 Contato</th>
                 <th className="px-2 py-3 text-left whitespace-nowrap border-r border-gray-700 min-w-[120px]">Cidade/Bairro</th>
                 <th className="px-2 py-3 text-left whitespace-nowrap border-r border-gray-700 min-w-[200px]">📍 Endereço</th>
                 <th className="px-2 py-3 text-left whitespace-nowrap border-r border-gray-700 min-w-[220px]">🔗 Link da Vaga</th>
                 <th className="px-2 py-3 text-center whitespace-nowrap border-r border-gray-700 min-w-[95px]">Tipo</th>
                 <th className="px-2 py-3 text-center whitespace-nowrap border-r border-gray-700 min-w-[120px]">💰 Salário</th>
                 <th className="px-2 py-3 text-center whitespace-nowrap border-r border-gray-700 min-w-[140px]">📊 Status</th>
                 <th className="px-2 py-3 text-center whitespace-nowrap w-12">🗑️</th>
               </tr>
            </thead>
            <tbody>
              {vagasCategoria.map((vaga, idx) => {
                const isExpanded = expandedId === vaga.id;
                return (
                  <tr
                    key={vaga.id}
                    className={`${
                      idx % 2 === 0 ? 'bg-white' : 'bg-gray-50'
                    } hover:bg-blue-50 transition-colors border-b border-gray-200`}
                  >
                    {/* Nº */}
                    <td className="px-2 py-2.5 text-center font-bold text-gray-500 border-r border-gray-100">
                      {vaga.id}
                    </td>
                    {/* Função */}
                    <td className="px-2 py-2.5 font-medium text-gray-800 border-r border-gray-100">
                      <button 
                        onClick={() => setExpandedId(isExpanded ? null : vaga.id)}
                        className="text-left hover:text-blue-700 transition-colors"
                        title="Clique para expandir detalhes"
                      >
                        {vaga.funcao}
                      </button>
                    </td>
                {/* Empresa + Telefone JUNTO */}
                    <td className="px-2 py-2.5 text-gray-700 border-r border-gray-100">
                       <div className="font-semibold text-xs text-gray-800">{vaga.empresa}</div>
                       {vaga.telefoneEmail && (
                         <div className="mt-1.5 space-y-0.5">
                           {vaga.telefoneEmail.split('|').map((part, i) => {
                             const trimmed = part.trim();
                             const isPhone = /\(\d{2}\)\s?\d{4,5}-?\d{4}/.test(trimmed) || trimmed.includes('☎') || trimmed.includes('WhatsApp') || trimmed.includes('📱');
                             const isEmail = trimmed.includes('@') || trimmed.includes('✉');
                             return (
                               <div key={i} className={`text-[11px] font-bold leading-snug ${isPhone ? 'text-green-700' : isEmail ? 'text-blue-700' : 'text-orange-700'}`}>
                                 {trimmed}
                               </div>
                             );
                           })}
                         </div>
                       )}
                       {!vaga.telefoneEmail && (
                         <div className="text-[10px] text-red-400 mt-1 italic">Sem telefone/email — ver link</div>
                       )}
                       <div className="text-[10px] text-gray-400 mt-0.5">Fonte: {vaga.fonte}</div>
                     </td>
                     {/* Cidade/Bairro */}
                     <td className="px-2 py-2.5 text-gray-700 border-r border-gray-100">
                       <span className="inline-flex items-center gap-1.5 text-xs">
                         {proximityIcon(vaga.cidadeBairro)}
                         {vaga.cidadeBairro}
                       </span>
                     </td>
                     {/* Endereço */}
                     <td className="px-2 py-2.5 text-gray-600 border-r border-gray-100">
                       <div className="text-xs leading-relaxed max-w-[280px]">
                         {vaga.endereco || <span className="text-gray-300 italic">Não informado</span>}
                       </div>
                     </td>
                     {/* Link da Vaga (URL visível copiável, sem botão) */}
                     <td className="px-2 py-2.5 border-r border-gray-100">
                       {vaga.link ? (
                         <div className="max-w-[280px]">
                           <span className="text-[11px] text-blue-600 break-all select-all cursor-text leading-snug block">{vaga.link}</span>
                         </div>
                       ) : (
                         <span className="text-gray-300 text-xs italic">—</span>
                       )}
                     </td>
                    {/* Tipo */}
                    <td className="px-2 py-2.5 text-center border-r border-gray-100">
                      <span className={`inline-block px-2 py-1 rounded-full text-[11px] font-semibold ${
                        vaga.tipo.includes('Estágio')
                          ? 'bg-purple-100 text-purple-700'
                          : vaga.tipo.includes('Home Care')
                          ? 'bg-orange-100 text-orange-700'
                          : vaga.tipo.includes('PJ') || vaga.tipo.includes('Autônomo')
                          ? 'bg-pink-100 text-pink-700'
                          : vaga.tipo.includes('Temporário') || vaga.tipo.includes('PSS')
                          ? 'bg-amber-100 text-amber-700'
                          : vaga.tipo.includes('Concurso')
                          ? 'bg-cyan-100 text-cyan-700'
                          : vaga.tipo.includes('Banco')
                          ? 'bg-gray-200 text-gray-600'
                          : 'bg-green-100 text-green-700'
                      }`}>
                        {vaga.tipo}
                      </span>
                    </td>
                    {/* Salário */}
                    <td className="px-2 py-2.5 text-center text-xs font-medium text-gray-700 border-r border-gray-100">
                      {vaga.salario}
                    </td>
                    {/* Status */}
                    <td className="px-2 py-2.5 text-center border-r border-gray-100">
                      {editingId === vaga.id ? (
                        <div className="flex flex-col gap-1">
                          <select
                            className="text-xs border border-gray-300 rounded px-1 py-1 focus:outline-none focus:ring-2 focus:ring-blue-400"
                            value={customStatus || vaga.status}
                            onChange={(e) => {
                              if (e.target.value === '__custom__') {
                                setCustomStatus('');
                              } else {
                                updateStatus(vaga.id, e.target.value);
                              }
                            }}
                          >
                            {STATUS_OPTIONS.map((s) => (
                              <option key={s} value={s}>
                                {s || '— Vazio —'}
                              </option>
                            ))}
                            <option value="__custom__">✏️ Outro...</option>
                          </select>
                          <button
                            className="text-xs text-gray-400 hover:text-gray-600"
                            onClick={() => {
                              setEditingId(null);
                              setCustomStatus('');
                            }}
                          >
                            Cancelar
                          </button>
                        </div>
                      ) : (
                        <button
                          className={`inline-block px-3 py-1 rounded-full text-xs font-semibold cursor-pointer hover:opacity-80 transition min-w-[90px] ${
                            statusColors[vaga.status] || 'bg-gray-200 text-gray-700'
                          }`}
                          onClick={() => setEditingId(vaga.id)}
                          title="Clique para alterar status"
                        >
                          {vaga.status || '— Clique —'}
                        </button>
                      )}
                    </td>
                    {/* Delete */}
                    <td className="px-2 py-2.5 text-center">
                      <button
                        onClick={() => deleteVaga(vaga.id)}
                        className="text-red-400 hover:text-red-600 transition text-sm"
                        title="Remover vaga"
                      >
                        🗑️
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    );
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-100 via-blue-50 to-slate-100">
      {/* Header */}
      <header className="bg-gradient-to-r from-blue-800 via-blue-700 to-indigo-800 text-white shadow-xl">
        <div className="max-w-[1800px] mx-auto px-4 py-5">
          <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-3">
            <div>
              <h1 className="text-2xl md:text-3xl font-extrabold tracking-tight flex items-center gap-2">
                <span className="text-3xl">💉</span> Painel de Vagas – Enfermagem
              </h1>
              <p className="text-blue-200 text-sm mt-1">
                📍 Base: R. Dionízio Dal'Negro, 56 - Colônia Rio Grande, São José dos Pinhais - PR, 83025-335
              </p>
              <p className="text-blue-300 text-xs mt-0.5">
                Prioridade: <span className="text-green-300 font-bold">● SJP</span> → <span className="text-yellow-300 font-bold">● Pinhais</span> → <span className="text-orange-300 font-bold">● Faz. Rio Grande</span> → <span className="text-blue-200 font-bold">● Curitiba/Região</span>
              </p>
            </div>
            <div className="flex items-center gap-4">
              <div className="hidden md:grid grid-cols-5 gap-2 text-center">
                <div className="bg-white/10 rounded-lg px-3 py-2">
                  <div className="text-xl font-bold">{stats.total}</div>
                  <div className="text-xs text-blue-200">Total</div>
                </div>
                <div className="bg-white/10 rounded-lg px-3 py-2">
                  <div className="text-xl font-bold">{stats.comStatus}</div>
                  <div className="text-xs text-blue-200">Atualizadas</div>
                </div>
                <div className="bg-white/10 rounded-lg px-3 py-2">
                  <div className="text-xl font-bold">{stats.enviei}</div>
                  <div className="text-xs text-blue-200">CV Enviado</div>
                </div>
                <div className="bg-white/10 rounded-lg px-3 py-2">
                  <div className="text-xl font-bold">{stats.entrevistas}</div>
                  <div className="text-xs text-blue-200">Entrevistas</div>
                </div>
                <div className="bg-white/10 rounded-lg px-3 py-2">
                  <div className="text-xl font-bold text-green-300">{stats.aprovados}</div>
                  <div className="text-xs text-blue-200">Aprovados</div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </header>

      {/* Toolbar */}
      <div className="max-w-[1800px] mx-auto px-4 py-4">
        <div className="bg-white rounded-xl shadow-md p-4 flex flex-col md:flex-row gap-3 items-start md:items-center">
          <div className="flex-1 w-full md:w-auto">
            <input
              type="text"
              placeholder="🔍 Buscar por função, empresa, cidade, telefone, endereço..."
              className="w-full border border-gray-300 rounded-lg px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-400 focus:border-blue-400"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
          <select
            className="border border-gray-300 rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-400"
            value={filterCategoria}
            onChange={(e) => setFilterCategoria(e.target.value as VagaCategoria | 'todas')}
          >
            <option value="todas">📋 Todas categorias</option>
            <option value="efetivas">🏥 Efetivas</option>
            <option value="estagios">📚 Estágios</option>
            <option value="outras">🏠 Outras</option>
          </select>
          <select
            className="border border-gray-300 rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-400"
            value={filterStatus}
            onChange={(e) => setFilterStatus(e.target.value)}
          >
            <option value="todas">🏷️ Todos status</option>
            <option value="">— Sem status —</option>
            {STATUS_OPTIONS.filter((s) => s !== '').map((s) => (
              <option key={s} value={s}>{s}</option>
            ))}
          </select>
          <button
            onClick={() => setShowAddForm(!showAddForm)}
            className="bg-green-600 hover:bg-green-700 text-white font-semibold px-4 py-2.5 rounded-lg text-sm transition flex items-center gap-1 whitespace-nowrap"
          >
            ➕ Adicionar Vaga
          </button>
          <button
            onClick={resetAllStatus}
            className="bg-gray-200 hover:bg-gray-300 text-gray-700 font-medium px-3 py-2.5 rounded-lg text-sm transition whitespace-nowrap"
          >
            🔄 Resetar
          </button>
        </div>

        {/* Mobile stats */}
        <div className="md:hidden grid grid-cols-5 gap-2 mt-3">
          <div className="bg-white rounded-lg px-2 py-2 text-center shadow">
            <div className="text-lg font-bold text-gray-700">{stats.total}</div>
            <div className="text-[10px] text-gray-400">Total</div>
          </div>
          <div className="bg-white rounded-lg px-2 py-2 text-center shadow">
            <div className="text-lg font-bold text-gray-700">{stats.comStatus}</div>
            <div className="text-[10px] text-gray-400">Atualizadas</div>
          </div>
          <div className="bg-white rounded-lg px-2 py-2 text-center shadow">
            <div className="text-lg font-bold text-blue-600">{stats.enviei}</div>
            <div className="text-[10px] text-gray-400">CV</div>
          </div>
          <div className="bg-white rounded-lg px-2 py-2 text-center shadow">
            <div className="text-lg font-bold text-emerald-600">{stats.entrevistas}</div>
            <div className="text-[10px] text-gray-400">Entrev.</div>
          </div>
          <div className="bg-white rounded-lg px-2 py-2 text-center shadow">
            <div className="text-lg font-bold text-green-600">{stats.aprovados}</div>
            <div className="text-[10px] text-gray-400">Aprov.</div>
          </div>
        </div>

        {/* Add Form */}
        {showAddForm && (
          <div className="bg-white rounded-xl shadow-md p-5 mt-4 border-2 border-green-200">
            <h3 className="font-bold text-lg mb-3 text-green-700">➕ Adicionar Nova Vaga</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
              <div>
                <label className="text-xs font-semibold text-gray-600 block mb-1">Função *</label>
                <input
                  className="w-full border rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-green-400"
                  placeholder="Ex: Técnico de Enfermagem"
                  value={newVaga.funcao}
                  onChange={(e) => setNewVaga({ ...newVaga, funcao: e.target.value })}
                />
              </div>
              <div>
                <label className="text-xs font-semibold text-gray-600 block mb-1">Empresa *</label>
                <input
                  className="w-full border rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-green-400"
                  placeholder="Ex: Hospital XYZ"
                  value={newVaga.empresa}
                  onChange={(e) => setNewVaga({ ...newVaga, empresa: e.target.value })}
                />
              </div>
              <div>
                <label className="text-xs font-semibold text-gray-600 block mb-1">Cidade/Bairro</label>
                <input
                  className="w-full border rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-green-400"
                  placeholder="Ex: São José dos Pinhais - PR"
                  value={newVaga.cidadeBairro}
                  onChange={(e) => setNewVaga({ ...newVaga, cidadeBairro: e.target.value })}
                />
              </div>
              <div>
                <label className="text-xs font-semibold text-gray-600 block mb-1">📍 Endereço Completo</label>
                <input
                  className="w-full border rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-green-400"
                  placeholder="R. Exemplo, 123, Centro, SJP - PR"
                  value={newVaga.endereco}
                  onChange={(e) => setNewVaga({ ...newVaga, endereco: e.target.value })}
                />
              </div>
              <div>
                <label className="text-xs font-semibold text-gray-600 block mb-1">📞 Telefone / WhatsApp / Email</label>
                <input
                  className="w-full border rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-green-400"
                  placeholder="(41) 9999-9999 / email@empresa.com"
                  value={newVaga.telefoneEmail}
                  onChange={(e) => setNewVaga({ ...newVaga, telefoneEmail: e.target.value })}
                />
              </div>
              <div>
                <label className="text-xs font-semibold text-gray-600 block mb-1">Link da Vaga</label>
                <input
                  className="w-full border rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-green-400"
                  placeholder="https://..."
                  value={newVaga.link}
                  onChange={(e) => setNewVaga({ ...newVaga, link: e.target.value })}
                />
              </div>
              <div>
                <label className="text-xs font-semibold text-gray-600 block mb-1">Tipo</label>
                <select
                  className="w-full border rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-green-400"
                  value={newVaga.tipo}
                  onChange={(e) => setNewVaga({ ...newVaga, tipo: e.target.value })}
                >
                  <option>Efetivo CLT</option>
                  <option>Estágio</option>
                  <option>Home Care</option>
                  <option>PJ</option>
                  <option>Temporário</option>
                  <option>PSS</option>
                  <option>Concurso Público</option>
                  <option>Banco de Talentos</option>
                  <option>PCD</option>
                </select>
              </div>
              <div>
                <label className="text-xs font-semibold text-gray-600 block mb-1">Salário/Bolsa</label>
                <input
                  className="w-full border rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-green-400"
                  placeholder="R$ ..."
                  value={newVaga.salario}
                  onChange={(e) => setNewVaga({ ...newVaga, salario: e.target.value })}
                />
              </div>
              <div>
                <label className="text-xs font-semibold text-gray-600 block mb-1">Categoria</label>
                <select
                  className="w-full border rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-green-400"
                  value={newVaga.categoria}
                  onChange={(e) => setNewVaga({ ...newVaga, categoria: e.target.value as VagaCategoria })}
                >
                  <option value="efetivas">Efetiva</option>
                  <option value="estagios">Estágio</option>
                  <option value="outras">Outra</option>
                </select>
              </div>
              <div>
                <label className="text-xs font-semibold text-gray-600 block mb-1">Fonte</label>
                <input
                  className="w-full border rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-green-400"
                  placeholder="Ex: Indeed, LinkedIn..."
                  value={newVaga.fonte}
                  onChange={(e) => setNewVaga({ ...newVaga, fonte: e.target.value })}
                />
              </div>
              <div>
                <label className="text-xs font-semibold text-gray-600 block mb-1">Forma de Contato (obs.)</label>
                <input
                  className="w-full border rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-green-400"
                  placeholder="Ex: Cadastro via Gupy"
                  value={newVaga.contato}
                  onChange={(e) => setNewVaga({ ...newVaga, contato: e.target.value })}
                />
              </div>
            </div>
            <div className="mt-4 flex gap-2">
              <button
                onClick={addVaga}
                className="bg-green-600 hover:bg-green-700 text-white font-bold px-6 py-2 rounded-lg text-sm transition"
              >
                ✅ Salvar Vaga
              </button>
              <button
                onClick={() => setShowAddForm(false)}
                className="bg-gray-200 hover:bg-gray-300 text-gray-700 font-medium px-4 py-2 rounded-lg text-sm transition"
              >
                Cancelar
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Tables */}
      <main className="max-w-[1800px] mx-auto px-4 pb-10">
        {categoriaOrder.map((cat) => renderTable(cat))}

        {filteredVagas.length === 0 && (
          <div className="text-center py-16 text-gray-400">
            <div className="text-5xl mb-3">🔍</div>
            <p className="text-lg">Nenhuma vaga encontrada com esses filtros.</p>
            <button
              className="mt-3 text-blue-500 hover:underline"
              onClick={() => {
                setSearch('');
                setFilterCategoria('todas');
                setFilterStatus('todas');
              }}
            >
              Limpar filtros
            </button>
          </div>
        )}
      </main>

      {/* Footer */}
      <footer className="bg-gray-800 text-gray-400 text-center py-4 text-xs">
        <p>
          💉 Assistente de Vagas de Enfermagem — São José dos Pinhais / Curitiba / Região Metropolitana
        </p>
        <p className="mt-1 text-gray-500">
          Dados obtidos em Jul/2026 de Indeed, LinkedIn, BNE, Glassdoor, InfoJobs, Catho, Gupy, Jooble e sites diretos.
          Telefones e endereços verificados. Os dados são salvos no seu navegador (localStorage).
        </p>
      </footer>
      <SpeedInsights />
    </div>
  );
}
