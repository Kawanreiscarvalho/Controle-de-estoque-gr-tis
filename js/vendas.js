// =============================================
// CONFIGURAÇÃO DO SISTEMA DE RELATÓRIOS DE VENDAS
// =============================================

// Instâncias dos gráficos
let graficoPizza = null;
let graficoBarras = null;
let graficoPagamentos = null;
let graficoLucro = null;

// Estado da aplicação
let estadoVendas = {
    historico: [],
    filtradas: [],
    periodo: 'mes',
    dataInicio: null,
    dataFim: null,
    operador: 'todos',
    paginaAtual: 1,
    itensPorPagina: 10,
    ordenacao: 'data_desc',
    busca: ''
};

// =============================================
// FUNÇÕES UTILITÁRIAS
// =============================================

// Formatar data para exibição
function formatarData(dataString) {
    const data = new Date(dataString);
    return data.toLocaleDateString('pt-BR', {
        day: '2-digit',
        month: '2-digit',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
    });
}

// Formatar data apenas (sem hora)
function formatarDataApenas(dataString) {
    const data = new Date(dataString);
    return data.toLocaleDateString('pt-BR');
}

// Calcular período com base na seleção
function calcularPeriodo(periodo) {
    const agora = new Date();
    let inicio, fim;
    
    agora.setHours(23, 59, 59, 999);
    fim = new Date(agora);
    
    switch(periodo) {
        case 'hoje':
            inicio = new Date(agora);
            inicio.setHours(0, 0, 0, 0);
            break;
            
        case 'ontem':
            inicio = new Date(agora);
            inicio.setDate(inicio.getDate() - 1);
            inicio.setHours(0, 0, 0, 0);
            fim = new Date(inicio);
            fim.setHours(23, 59, 59, 999);
            break;
            
        case 'semana':
            inicio = new Date(agora);
            inicio.setDate(inicio.getDate() - inicio.getDay());
            inicio.setHours(0, 0, 0, 0);
            break;
            
        case 'mes':
            inicio = new Date(agora.getFullYear(), agora.getMonth(), 1);
            inicio.setHours(0, 0, 0, 0);
            break;
            
        case 'ultimo_mes':
            inicio = new Date(agora.getFullYear(), agora.getMonth() - 1, 1);
            inicio.setHours(0, 0, 0, 0);
            fim = new Date(agora.getFullYear(), agora.getMonth(), 0);
            fim.setHours(23, 59, 59, 999);
            break;
            
        case 'trimestre':
            inicio = new Date(agora);
            inicio.setMonth(inicio.getMonth() - 3);
            inicio.setHours(0, 0, 0, 0);
            break;
            
        case 'semestre':
            inicio = new Date(agora);
            inicio.setMonth(inicio.getMonth() - 6);
            inicio.setHours(0, 0, 0, 0);
            break;
            
        case 'ano':
            inicio = new Date(agora.getFullYear(), 0, 1);
            inicio.setHours(0, 0, 0, 0);
            break;
            
        case 'todos':
            inicio = new Date(0);
            break;
            
        default:
            inicio = new Date(agora.getFullYear(), agora.getMonth(), 1);
            inicio.setHours(0, 0, 0, 0);
    }
    
    return { inicio, fim };
}

// Carregar histórico de vendas
function carregarHistoricoVendas() {
    try {
        const historicoSalvo = localStorage.getItem('pdv_historico_vendas');
        if (historicoSalvo) {
            estadoVendas.historico = JSON.parse(historicoSalvo);
            console.log(`Carregadas ${estadoVendas.historico.length} vendas do histórico`);
        } else {
            estadoVendas.historico = [];
            console.log('Nenhum histórico de vendas encontrado');
        }
    } catch (error) {
        console.error('Erro ao carregar histórico de vendas:', error);
        estadoVendas.historico = [];
        showNotification('Erro ao carregar histórico de vendas!', 'error');
    }
}

// Aplicar filtros às vendas
function aplicarFiltros() {
    const periodoSelect = document.getElementById('periodoVendas');
    const dataInicioInput = document.getElementById('dataInicio');
    const dataFimInput = document.getElementById('dataFim');
    const operadorSelect = document.getElementById('operadorFiltro');
    const buscaInput = document.getElementById('buscaVendas');
    
    // Atualizar estado
    estadoVendas.periodo = periodoSelect.value;
    estadoVendas.dataInicio = dataInicioInput.value;
    estadoVendas.dataFim = dataFimInput.value;
    estadoVendas.operador = operadorSelect.value;
    estadoVendas.busca = buscaInput.value.toLowerCase().trim();
    estadoVendas.paginaAtual = 1;
    
    let vendasFiltradas = [...estadoVendas.historico];
    
    // Filtrar por período
    if (estadoVendas.periodo !== 'personalizado') {
        const { inicio, fim } = calcularPeriodo(estadoVendas.periodo);
        vendasFiltradas = vendasFiltradas.filter(venda => {
            const dataVenda = new Date(venda.data);
            return dataVenda >= inicio && dataVenda <= fim;
        });
    } else if (estadoVendas.dataInicio && estadoVendas.dataFim) {
        const inicio = new Date(estadoVendas.dataInicio);
        const fim = new Date(estadoVendas.dataFim);
        fim.setHours(23, 59, 59, 999);
        
        vendasFiltradas = vendasFiltradas.filter(venda => {
            const dataVenda = new Date(venda.data);
            return dataVenda >= inicio && dataVenda <= fim;
        });
    }
    
    // Filtrar por operador
    if (estadoVendas.operador !== 'todos') {
        vendasFiltradas = vendasFiltradas.filter(venda => 
            venda.operador === estadoVendas.operador
        );
    }
    
    // Filtrar por busca
    if (estadoVendas.busca) {
        vendasFiltradas = vendasFiltradas.filter(venda => {
            return (
                venda.numero.toString().includes(estadoVendas.busca) ||
                venda.operador.toLowerCase().includes(estadoVendas.busca) ||
                venda.metodoPagamento.toLowerCase().includes(estadoVendas.busca) ||
                venda.itens.some(item => 
                    item.nome.toLowerCase().includes(estadoVendas.busca) ||
                    item.codigo.toLowerCase().includes(estadoVendas.busca)
                )
            );
        });
    }
    
    // Ordenar vendas
    vendasFiltradas.sort((a, b) => {
        const dataA = new Date(a.data);
        const dataB = new Date(b.data);
        
        switch(estadoVendas.ordenacao) {
            case 'data_desc':
                return dataB - dataA;
            case 'data_asc':
                return dataA - dataB;
            case 'valor_desc':
                return b.total - a.total;
            case 'valor_asc':
                return a.total - b.total;
            default:
                return dataB - dataA;
        }
    });
    
    estadoVendas.filtradas = vendasFiltradas;
    
    // Atualizar interface
    atualizarResumo();
    atualizarTabela();
    atualizarGraficos();
}

// =============================================
// FUNÇÕES DE RESUMO E ESTATÍSTICAS
// =============================================

function atualizarResumo() {
    const vendas = estadoVendas.filtradas;
    
    // Calcular totais
    const totalVendas = vendas.length;
    const valorTotal = vendas.reduce((total, venda) => total + venda.total, 0);
    const produtosVendidos = vendas.reduce((total, venda) => 
        total + venda.itens.reduce((sum, item) => sum + item.quantidade, 0), 0
    );
    
    // Calcular ticket médio
    const ticketMedio = totalVendas > 0 ? valorTotal / totalVendas : 0;
    
    // Calcular lucro total (estimado)
    const produtosEstoque = JSON.parse(localStorage.getItem('pdv_estoque_produtos')) || [];
    const lucroTotal = vendas.reduce((total, venda) => {
        const lucroVenda = venda.itens.reduce((lucroItem, item) => {
            const produto = produtosEstoque.find(p => p.id === item.id);
            if (produto) {
                const custo = produto.precoCompra * item.quantidade;
                const receita = item.total;
                return lucroItem + (receita - custo);
            }
            return lucroItem + (item.total * 0.5); // Estimativa de 50% de lucro
        }, 0);
        return total + lucroVenda;
    }, 0);
    
    // Calcular rendimento mensal
    const hoje = new Date();
    const primeiroDiaMes = new Date(hoje.getFullYear(), hoje.getMonth(), 1);
    const vendasEsteMes = estadoVendas.historico.filter(venda => {
        const dataVenda = new Date(venda.data);
        return dataVenda >= primeiroDiaMes;
    });
    const rendimentoMensal = vendasEsteMes.reduce((total, venda) => total + venda.total, 0);
    
    // Atualizar elementos DOM
    document.getElementById('totalVendas').textContent = totalVendas;
    document.getElementById('valorTotalVendas').textContent = formatCurrency(valorTotal);
    document.getElementById('ticketMedio').textContent = formatCurrency(ticketMedio);
    document.getElementById('produtosVendidos').textContent = produtosVendidos;
    document.getElementById('lucroTotal').textContent = formatCurrency(lucroTotal);
    document.getElementById('rendimentoMensal').textContent = formatCurrency(rendimentoMensal);
    
    // Animar cards que tiveram alterações
    animarCardsResumo();
}

function animarCardsResumo() {
    const cards = document.querySelectorAll('.resumo-card');
    cards.forEach(card => {
        card.classList.add('pulse-animation');
        setTimeout(() => {
            card.classList.remove('pulse-animation');
        }, 300);
    });
}

// =============================================
// FUNÇÕES DE GRÁFICOS
// =============================================

function atualizarGraficos() {
    atualizarGraficoPizza();
    atualizarGraficoBarras();
    atualizarGraficoPagamentos();
    atualizarGraficoLucro();
}

function atualizarGraficoPizza() {
    const tipo = document.getElementById('tipoGraficoPizza').value;
    const vendas = estadoVendas.filtradas;
    
    // Agrupar por categoria
    const categorias = {};
    const produtosEstoque = JSON.parse(localStorage.getItem('pdv_estoque_produtos')) || [];
    
    vendas.forEach(venda => {
        venda.itens.forEach(item => {
            // Buscar categoria do produto
            let categoria = item.categoria;
            if (!categoria) {
                const produto = produtosEstoque.find(p => p.id === item.id);
                if (produto) {
                    categoria = getCategoriaNome(produto.categoria);
                }
            }
            categoria = categoria || 'Outros';
            
            if (!categorias[categoria]) {
                categorias[categoria] = {
                    quantidade: 0,
                    valor: 0
                };
            }
            
            categorias[categoria].quantidade += item.quantidade;
            categorias[categoria].valor += item.total;
        });
    });
    
    // Preparar dados para o gráfico
    const labels = Object.keys(categorias);
    const data = labels.map(cat => 
        tipo === 'quantidade' ? categorias[cat].quantidade : categorias[cat].valor
    );
    
    const ctx = document.getElementById('graficoPizza').getContext('2d');
    
    // Destruir gráfico anterior se existir
    if (graficoPizza) {
        graficoPizza.destroy();
    }
    
    // Cores para as categorias
    const cores = [
        '#ff7b00', '#4299e1', '#48bb78', '#ed8936', 
        '#9f7aea', '#f56565', '#0bc5ea', '#a0aec0',
        '#68d391', '#f687b3', '#4fd1c7', '#d69e2e'
    ];
    
    graficoPizza = new Chart(ctx, {
        type: 'pie',
        data: {
            labels: labels,
            datasets: [{
                data: data,
                backgroundColor: cores.slice(0, labels.length),
                borderWidth: 1,
                hoverOffset: 20
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: {
                    display: false
                },
                tooltip: {
                    callbacks: {
                        label: function(context) {
                            const label = context.label || '';
                            const value = context.raw || 0;
                            const total = context.dataset.data.reduce((a, b) => a + b, 0);
                            const percentage = Math.round((value / total) * 100);
                            
                            if (tipo === 'quantidade') {
                                const valorCategoria = categorias[context.label].valor;
                                return `${label}: ${value} unidades (${percentage}%) - ${formatCurrency(valorCategoria)}`;
                            } else {
                                return `${label}: ${formatCurrency(value)} (${percentage}%)`;
                            }
                        }
                    }
                }
            }
        }
    });
    
    // Atualizar legenda
    atualizarLegendaPizza(labels, data, categorias, tipo);
}

function atualizarLegendaPizza(labels, data, categorias, tipo) {
    const legendaContainer = document.getElementById('legendaPizza');
    legendaContainer.innerHTML = '';
    
    const cores = [
        '#ff7b00', '#4299e1', '#48bb78', '#ed8936', 
        '#9f7aea', '#f56565', '#0bc5ea', '#a0aec0'
    ];
    
    labels.forEach((label, index) => {
        const item = document.createElement('div');
        item.className = 'legenda-item';
        
        const valor = tipo === 'quantidade' 
            ? `${data[index]} unidades` 
            : formatCurrency(data[index]);
        
        const valorComplementar = tipo === 'quantidade'
            ? formatCurrency(categorias[label].valor)
            : `${categorias[label].quantidade} unidades`;
        
        item.innerHTML = `
            <span class="legenda-color" style="background-color: ${cores[index % cores.length]}"></span>
            <span class="legenda-texto">
                <strong>${label}</strong>
                <span>${valor} (${valorComplementar})</span>
            </span>
        `;
        
        legendaContainer.appendChild(item);
    });
}

function atualizarGraficoBarras() {
    const tipo = document.getElementById('tipoGraficoBarras').value;
    const vendas = estadoVendas.filtradas;
    
    // Agrupar por período
    let grupos = {};
    const agora = new Date();
    
    vendas.forEach(venda => {
        const dataVenda = new Date(venda.data);
        let chave;
        
        if (tipo === 'diario') {
            chave = dataVenda.toLocaleDateString('pt-BR');
        } else if (tipo === 'semanal') {
            const semana = Math.ceil(dataVenda.getDate() / 7);
            chave = `Semana ${semana}`;
        } else {
            chave = dataVenda.toLocaleDateString('pt-BR', { month: 'long' });
            chave = chave.charAt(0).toUpperCase() + chave.slice(1);
        }
        
        if (!grupos[chave]) {
            grupos[chave] = {
                quantidade: 0,
                valor: 0
            };
        }
        
        grupos[chave].quantidade++;
        grupos[chave].valor += venda.total;
    });
    
    // Ordenar por data
    const chavesOrdenadas = Object.keys(grupos).sort((a, b) => {
        if (tipo === 'diario') {
            return new Date(a.split('/').reverse().join('-')) - new Date(b.split('/').reverse().join('-'));
        }
        return 0;
    });
    
    const labels = chavesOrdenadas;
    const valores = chavesOrdenadas.map(chave => grupos[chave].valor);
    
    const ctx = document.getElementById('graficoBarras').getContext('2d');
    
    // Destruir gráfico anterior se existir
    if (graficoBarras) {
        graficoBarras.destroy();
    }
    
    graficoBarras = new Chart(ctx, {
        type: 'bar',
        data: {
            labels: labels,
            datasets: [{
                label: 'Valor em Vendas',
                data: valores,
                backgroundColor: 'rgba(255, 123, 0, 0.7)',
                borderColor: 'rgba(255, 123, 0, 1)',
                borderWidth: 1,
                borderRadius: 5
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            scales: {
                y: {
                    beginAtZero: true,
                    ticks: {
                        callback: function(value) {
                            return formatCurrency(value);
                        }
                    }
                }
            },
            plugins: {
                tooltip: {
                    callbacks: {
                        label: function(context) {
                            return `Valor: ${formatCurrency(context.raw)}`;
                        }
                    }
                }
            }
        }
    });
}

function atualizarGraficoPagamentos() {
    const vendas = estadoVendas.filtradas;
    
    // Agrupar por método de pagamento
    const metodos = {};
    
    vendas.forEach(venda => {
        const metodo = venda.metodoPagamento || 'dinheiro';
        if (!metodos[metodo]) {
            metodos[metodo] = {
                quantidade: 0,
                valor: 0
            };
        }
        
        metodos[metodo].quantidade++;
        metodos[metodo].valor += venda.total;
    });
    
    const labels = Object.keys(metodos);
    const data = labels.map(metodo => metodos[metodo].valor);
    
    const ctx = document.getElementById('graficoPagamentos').getContext('2d');
    
    // Destruir gráfico anterior se existir
    if (graficoPagamentos) {
        graficoPagamentos.destroy();
    }
    
    // Cores para métodos de pagamento
    const cores = {
        'dinheiro': '#48bb78',
        'cartao': '#4299e1',
        'pix': '#9f7aea',
        'debito': '#f56565',
        'credito': '#ed8936'
    };
    
    const backgroundColors = labels.map(metodo => cores[metodo] || '#a0aec0');
    
    graficoPagamentos = new Chart(ctx, {
        type: 'doughnut',
        data: {
            labels: labels.map(m => m.charAt(0).toUpperCase() + m.slice(1)),
            datasets: [{
                data: data,
                backgroundColor: backgroundColors,
                borderWidth: 1,
                hoverOffset: 15
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: {
                    display: false
                },
                tooltip: {
                    callbacks: {
                        label: function(context) {
                            const metodo = labels[context.dataIndex];
                            const info = metodos[metodo];
                            const total = context.dataset.data.reduce((a, b) => a + b, 0);
                            const percentage = Math.round((context.raw / total) * 100);
                            
                            return [
                                `Método: ${metodo.charAt(0).toUpperCase() + metodo.slice(1)}`,
                                `Valor: ${formatCurrency(context.raw)} (${percentage}%)`,
                                `Transações: ${info.quantidade}`
                            ];
                        }
                    }
                }
            }
        }
    });
    
    // Atualizar legenda
    atualizarLegendaPagamentos(labels, metodos);
}

function atualizarLegendaPagamentos(labels, metodos) {
    const legendaContainer = document.getElementById('legendaPagamentos');
    legendaContainer.innerHTML = '';
    
    const cores = {
        'dinheiro': '#48bb78',
        'cartao': '#4299e1',
        'pix': '#9f7aea',
        'debito': '#f56565',
        'credito': '#ed8936'
    };
    
    labels.forEach(metodo => {
        const info = metodos[metodo];
        const item = document.createElement('div');
        item.className = 'legenda-item';
        
        item.innerHTML = `
            <span class="legenda-color" style="background-color: ${cores[metodo] || '#a0aec0'}"></span>
            <span class="legenda-texto">
                <strong>${metodo.charAt(0).toUpperCase() + metodo.slice(1)}</strong>
                <span>${info.quantidade} transações - ${formatCurrency(info.valor)}</span>
            </span>
        `;
        
        legendaContainer.appendChild(item);
    });
}

function atualizarGraficoLucro() {
    const vendas = estadoVendas.filtradas;
    const produtosEstoque = JSON.parse(localStorage.getItem('pdv_estoque_produtos')) || [];
    
    // Agrupar por dia e calcular lucro
    const lucroPorDia = {};
    
    vendas.forEach(venda => {
        const data = new Date(venda.data).toLocaleDateString('pt-BR');
        
        // Calcular lucro da venda
        const lucroVenda = venda.itens.reduce((total, item) => {
            const produto = produtosEstoque.find(p => p.id === item.id);
            if (produto) {
                const custo = produto.precoCompra * item.quantidade;
                return total + (item.total - custo);
            }
            return total + (item.total * 0.5); // Estimativa de 50% de lucro
        }, 0);
        
        if (!lucroPorDia[data]) {
            lucroPorDia[data] = 0;
        }
        
        lucroPorDia[data] += lucroVenda;
    });
    
    // Ordenar por data
    const datasOrdenadas = Object.keys(lucroPorDia).sort((a, b) => 
        new Date(a.split('/').reverse().join('-')) - new Date(b.split('/').reverse().join('-'))
    );
    
    const labels = datasOrdenadas;
    const data = datasOrdenadas.map(data => lucroPorDia[data]);
    
    const ctx = document.getElementById('graficoLucro').getContext('2d');
    
    // Destruir gráfico anterior se existir
    if (graficoLucro) {
        graficoLucro.destroy();
    }
    
    // Verificar se há dados de lucro
    if (datasOrdenadas.length === 0) {
        ctx.clearRect(0, 0, ctx.canvas.width, ctx.canvas.height);
        ctx.font = '16px Arial';
        ctx.fillStyle = '#718096';
        ctx.textAlign = 'center';
        ctx.fillText('Sem dados de lucro disponíveis', ctx.canvas.width / 2, ctx.canvas.height / 2);
        return;
    }
    
    graficoLucro = new Chart(ctx, {
        type: 'line',
        data: {
            labels: labels,
            datasets: [{
                label: 'Lucro Diário',
                data: data,
                backgroundColor: 'rgba(72, 187, 120, 0.2)',
                borderColor: 'rgba(72, 187, 120, 1)',
                borderWidth: 2,
                fill: true,
                tension: 0.4
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            scales: {
                y: {
                    beginAtZero: true,
                    ticks: {
                        callback: function(value) {
                            return formatCurrency(value);
                        }
                    }
                }
            },
            plugins: {
                tooltip: {
                    callbacks: {
                        label: function(context) {
                            return `Lucro: ${formatCurrency(context.raw)}`;
                        }
                    }
                }
            }
        }
    });
}

// =============================================
// FUNÇÕES DA TABELA DE VENDAS
// =============================================

function atualizarTabela() {
    const tbody = document.getElementById('tabelaVendasBody');
    if (!tbody) return;
    
    tbody.innerHTML = '';
    
    // Calcular páginas
    const inicio = (estadoVendas.paginaAtual - 1) * estadoVendas.itensPorPagina;
    const fim = inicio + estadoVendas.itensPorPagina;
    const vendasPagina = estadoVendas.filtradas.slice(inicio, fim);
    
    // Atualizar informações da página
    const totalPaginas = Math.ceil(estadoVendas.filtradas.length / estadoVendas.itensPorPagina);
    document.getElementById('infoPagina').textContent = `Página ${estadoVendas.paginaAtual} de ${totalPaginas}`;
    document.getElementById('vendasMostradas').textContent = vendasPagina.length;
    document.getElementById('totalVendasTabela').textContent = estadoVendas.filtradas.length;
    
    // Habilitar/desabilitar botões de paginação
    document.getElementById('paginaAnterior').disabled = estadoVendas.paginaAtual <= 1;
    document.getElementById('paginaProxima').disabled = estadoVendas.paginaAtual >= totalPaginas;
    
    // Preencher tabela
    vendasPagina.forEach(venda => {
        const tr = document.createElement('tr');
        
        // Calcular total de itens
        const totalItens = venda.itens.reduce((total, item) => total + item.quantidade, 0);
        
        // Formatar itens (mostrar apenas os primeiros 2)
        const itensFormatados = venda.itens.slice(0, 2).map(item => 
            `${item.quantidade}x ${item.nome}`
        ).join(', ');
        
        const itensExtra = venda.itens.length > 2 ? ` e mais ${venda.itens.length - 2}...` : '';
        
        // Icone do método de pagamento
        let iconePagamento = 'fas fa-money-bill-wave';
        let classePagamento = 'pagamento-dinheiro';
        
        if (venda.metodoPagamento === 'cartao') {
            iconePagamento = 'fas fa-credit-card';
            classePagamento = 'pagamento-cartao';
        } else if (venda.metodoPagamento === 'pix') {
            iconePagamento = 'fas fa-qrcode';
            classePagamento = 'pagamento-pix';
        }
        
        tr.innerHTML = `
            <td><strong>#${venda.numero}</strong></td>
            <td>${formatarData(venda.data)}</td>
            <td>
                <div class="venda-item">
                    <div class="venda-produto">
                        <span>${itensFormatados}${itensExtra}</span>
                        <span>${totalItens} itens</span>
                    </div>
                </div>
            </td>
            <td class="venda-valor">${formatCurrency(venda.total)}</td>
            <td>
                ${venda.desconto > 0 ? 
                    `<span class="venda-desconto">${venda.desconto}%</span><br>
                     <small>${formatCurrency(venda.valorDesconto || 0)}</small>` : 
                    'Sem desconto'
                }
            </td>
            <td>
                <div class="venda-pagamento ${classePagamento}">
                    <i class="${iconePagamento}"></i>
                    <span>${venda.metodoPagamento.charAt(0).toUpperCase() + venda.metodoPagamento.slice(1)}</span>
                </div>
            </td>
            <td>${venda.operador || 'Operador'}</td>
            <td>
                <div class="btn-acoes">
                    <button class="btn-ver" onclick="verDetalhesVenda(${venda.id})">
                        <i class="fas fa-eye"></i> Ver
                    </button>
                    <button class="btn-imprimir" onclick="imprimirVenda(${venda.id})">
                        <i class="fas fa-print"></i> Imprimir
                    </button>
                </div>
            </td>
        `;
        
        tbody.appendChild(tr);
    });
    
    // Se não houver vendas
    if (vendasPagina.length === 0) {
        const tr = document.createElement('tr');
        tr.innerHTML = `
            <td colspan="8" style="text-align: center; padding: 40px; color: #a0aec0;">
                <i class="fas fa-shopping-cart" style="font-size: 48px; margin-bottom: 15px;"></i>
                <h3 style="margin-bottom: 10px;">Nenhuma venda encontrada</h3>
                <p>Tente ajustar os filtros ou período de busca.</p>
            </td>
        `;
        tbody.appendChild(tr);
    }
}

function verDetalhesVenda(idVenda) {
    const venda = estadoVendas.historico.find(v => v.id === idVenda);
    if (!venda) {
        showNotification('Venda não encontrada!', 'error');
        return;
    }
    
    // Calcular lucro da venda
    const produtosEstoque = JSON.parse(localStorage.getItem('pdv_estoque_produtos')) || [];
    const lucroVenda = venda.itens.reduce((total, item) => {
        const produto = produtosEstoque.find(p => p.id === item.id);
        if (produto) {
            const custo = produto.precoCompra * item.quantidade;
            return total + (item.total - custo);
        }
        return total + (item.total * 0.5); // Estimativa de 50% de lucro
    }, 0);
    
    // Preparar HTML dos detalhes
    let itensHTML = '';
    venda.itens.forEach((item, index) => {
        const produto = produtosEstoque.find(p => p.id === item.id);
        const custoItem = produto ? produto.precoCompra * item.quantidade : item.total * 0.5;
        const lucroItem = item.total - custoItem;
        const margemLucro = ((lucroItem / item.total) * 100).toFixed(1);
        
        itensHTML += `
            <tr>
                <td>${index + 1}</td>
                <td>
                    <strong>${item.nome}</strong><br>
                    <small>Código: ${item.codigo || 'N/A'}</small>
                </td>
                <td>${item.categoria || 'N/A'}</td>
                <td>${item.quantidade}</td>
                <td>${formatCurrency(item.precoUnitario)}</td>
                <td>${formatCurrency(item.total)}</td>
                <td style="color: ${lucroItem >= 0 ? '#48bb78' : '#f56565'}">
                    ${formatCurrency(lucroItem)}<br>
                    <small>(${margemLucro}% margem)</small>
                </td>
            </tr>
        `;
    });
    
    // Montar HTML completo
    const detalhesHTML = `
        <div class="detalhes-info">
            <div class="info-item">
                <span class="info-label">Número da Venda</span>
                <span class="info-value">#${venda.numero}</span>
            </div>
            <div class="info-item">
                <span class="info-label">Data e Hora</span>
                <span class="info-value">${formatarData(venda.data)}</span>
            </div>
            <div class="info-item">
                <span class="info-label">Operador</span>
                <span class="info-value">${venda.operador}</span>
            </div>
            <div class="info-item">
                <span class="info-label">Método de Pagamento</span>
                <span class="info-value">${venda.metodoPagamento.toUpperCase()}</span>
            </div>
            <div class="info-item">
                <span class="info-label">Total de Itens</span>
                <span class="info-value">${venda.itens.length}</span>
            </div>
            <div class="info-item">
                <span class="info-label">Lucro da Venda</span>
                <span class="info-value" style="color: ${lucroVenda >= 0 ? '#48bb78' : '#f56565'}">
                    ${formatCurrency(lucroVenda)}
                </span>
            </div>
        </div>
        
        <div class="detalhes-itens">
            <h4><i class="fas fa-boxes"></i> Itens da Venda</h4>
            <table class="itens-table">
                <thead>
                    <tr>
                        <th>#</th>
                        <th>Produto</th>
                        <th>Categoria</th>
                        <th>Qtd</th>
                        <th>Preço Unit.</th>
                        <th>Total</th>
                        <th>Lucro</th>
                    </tr>
                </thead>
                <tbody>
                    ${itensHTML}
                </tbody>
            </table>
        </div>
        
        <div class="detalhes-totais">
            <h4><i class="fas fa-calculator"></i> Resumo Financeiro</h4>
            <div class="totais-grid">
                <div class="total-item">
                    <span>Subtotal:</span>
                    <span>${formatCurrency(venda.subtotal)}</span>
                </div>
                <div class="total-item">
                    <span>Desconto (${venda.desconto}%):</span>
                    <span style="color: #f56565;">-${formatCurrency(venda.valorDesconto || 0)}</span>
                </div>
                <div class="total-item">
                    <span>Custo Estimado:</span>
                    <span>${formatCurrency(venda.total - lucroVenda)}</span>
                </div>
                <div class="total-item final">
                    <span>TOTAL VENDA:</span>
                    <span>${formatCurrency(venda.total)}</span>
                </div>
                <div class="total-item final" style="color: ${lucroVenda >= 0 ? '#48bb78' : '#f56565'}">
                    <span>LUCRO LÍQUIDO:</span>
                    <span>${formatCurrency(lucroVenda)}</span>
                </div>
            </div>
        </div>
    `;
    
    // Atualizar elementos
    document.getElementById('detalhesNumeroVenda').textContent = venda.numero;
    document.getElementById('detalhesVendaBody').innerHTML = detalhesHTML;
    
    // Mostrar container de detalhes
    const container = document.getElementById('detalhesVendaContainer');
    container.style.display = 'block';
    
    // Rolar para os detalhes
    container.scrollIntoView({ behavior: 'smooth' });
}

function imprimirVenda(idVenda) {
    const venda = estadoVendas.historico.find(v => v.id === idVenda);
    if (!venda) {
        showNotification('Venda não encontrada!', 'error');
        return;
    }
    
    // Gerar comprovante em formato de texto
    const comprovante = gerarComprovanteVenda(venda);
    
    // Abrir nova janela para impressão
    const janelaImpressao = window.open('', '_blank');
    janelaImpressao.document.write(`
        <!DOCTYPE html>
        <html>
        <head>
            <title>Comprovante Venda #${venda.numero}</title>
            <style>
                body { font-family: Arial, sans-serif; margin: 20px; }
                .comprovante { max-width: 400px; margin: 0 auto; }
                .header { text-align: center; margin-bottom: 20px; }
                .header h1 { color: #333; font-size: 18px; margin: 0; }
                .info { margin-bottom: 15px; }
                .info-item { display: flex; justify-content: space-between; margin-bottom: 5px; }
                .itens { margin: 15px 0; }
                .item { display: flex; justify-content: space-between; margin-bottom: 8px; border-bottom: 1px solid #eee; padding-bottom: 8px; }
                .totais { border-top: 2px solid #333; padding-top: 15px; }
                .total { display: flex; justify-content: space-between; font-weight: bold; margin-bottom: 5px; }
                .footer { text-align: center; margin-top: 30px; color: #666; font-size: 12px; }
                @media print {
                    body { margin: 0; }
                    button { display: none; }
                }
            </style>
        </head>
        <body>
            <div class="comprovante">
                <div class="header">
                    <h1>PDV - PAPELARIA & ELETRÔNICOS</h1>
                    <p>Comprovante de Venda #${venda.numero}</p>
                </div>
                
                <div class="info">
                    <div class="info-item">
                        <span>Data:</span>
                        <span>${formatarData(venda.data)}</span>
                    </div>
                    <div class="info-item">
                        <span>Operador:</span>
                        <span>${venda.operador}</span>
                    </div>
                    <div class="info-item">
                        <span>Pagamento:</span>
                        <span>${venda.metodoPagamento.toUpperCase()}</span>
                    </div>
                </div>
                
                <div class="itens">
                    <h3>Itens da Venda:</h3>
                    ${venda.itens.map(item => `
                        <div class="item">
                            <span>${item.quantidade}x ${item.nome}</span>
                            <span>${formatCurrency(item.total)}</span>
                        </div>
                    `).join('')}
                </div>
                
                <div class="totais">
                    <div class="total">
                        <span>Subtotal:</span>
                        <span>${formatCurrency(venda.subtotal)}</span>
                    </div>
                    ${venda.desconto > 0 ? `
                        <div class="total">
                            <span>Desconto (${venda.desconto}%):</span>
                            <span>-${formatCurrency(venda.valorDesconto || 0)}</span>
                        </div>
                    ` : ''}
                    <div class="total" style="font-size: 16px;">
                        <span>TOTAL:</span>
                        <span>${formatCurrency(venda.total)}</span>
                    </div>
                </div>
                
                <div class="footer">
                    <p>Obrigado pela preferência!</p>
                    <p>PDV - Sistema de Gestão Comercial</p>
                </div>
            </div>
            
            <div style="text-align: center; margin-top: 20px;">
                <button onclick="window.print()" style="padding: 10px 20px; background: #ff7b00; color: white; border: none; border-radius: 5px; cursor: pointer;">
                    <i class="fas fa-print"></i> Imprimir Comprovante
                </button>
                <button onclick="window.close()" style="padding: 10px 20px; background: #666; color: white; border: none; border-radius: 5px; cursor: pointer; margin-left: 10px;">
                    Fechar
                </button>
            </div>
        </body>
        </html>
    `);
    janelaImpressao.document.close();
    
    showNotification(`Comprovante da venda #${venda.numero} gerado!`, 'success');
}

// =============================================
// FUNÇÕES DE EXPORTAÇÃO
// =============================================

function abrirModalExportar() {
    const modal = document.getElementById('modalExportar');
    if (modal) {
        modal.style.display = 'flex';
    }
}

function exportarRelatorio() {
    const formato = document.getElementById('formatoExportar').value;
    const periodo = document.getElementById('periodoExportar').value;
    
    // Preparar dados para exportação
    let dadosExportar;
    
    if (periodo === 'filtro_atual') {
        dadosExportar = estadoVendas.filtradas;
    } else if (periodo === 'todos') {
        dadosExportar = estadoVendas.historico;
    } else {
        const dataInicio = document.getElementById('exportDataInicio').value;
        const dataFim = document.getElementById('exportDataFim').value;
        
        if (!dataInicio || !dataFim) {
            showNotification('Informe o período personalizado!', 'warning');
            return;
        }
        
        const inicio = new Date(dataInicio);
        const fim = new Date(dataFim);
        fim.setHours(23, 59, 59, 999);
        
        dadosExportar = estadoVendas.historico.filter(venda => {
            const dataVenda = new Date(venda.data);
            return dataVenda >= inicio && dataVenda <= fim;
        });
    }
    
    // Calcular estatísticas
    const estatisticas = {
        totalVendas: dadosExportar.length,
        valorTotal: dadosExportar.reduce((total, venda) => total + venda.total, 0),
        produtosVendidos: dadosExportar.reduce((total, venda) => 
            total + venda.itens.reduce((sum, item) => sum + item.quantidade, 0), 0
        ),
        ticketMedio: dadosExportar.length > 0 ? 
            dadosExportar.reduce((total, venda) => total + venda.total, 0) / dadosExportar.length : 0,
        dataExportacao: new Date().toISOString(),
        periodo: periodo === 'filtro_atual' ? estadoVendas.periodo : periodo
    };
    
    // Preparar objeto completo
    const relatorioCompleto = {
        estatisticas: estatisticas,
        vendas: dadosExportar,
        produtosEstoque: JSON.parse(localStorage.getItem('pdv_estoque_produtos')) || []
    };
    
    // Exportar conforme formato
    if (formato === 'json') {
        exportarParaJSON(relatorioCompleto);
    } else if (formato === 'csv') {
        exportarParaCSV(dadosExportar);
    } else {
        showNotification('Exportação em PDF ainda não implementada!', 'warning');
    }
    
    // Fechar modal
    const modal = document.getElementById('modalExportar');
    if (modal) {
        modal.style.display = 'none';
    }
}

function exportarParaJSON(dados) {
    const dataStr = JSON.stringify(dados, null, 2);
    const dataUri = 'data:application/json;charset=utf-8,'+ encodeURIComponent(dataStr);
    
    const nomeArquivo = `relatorio_vendas_${new Date().toISOString().slice(0,10)}.json`;
    
    const linkElement = document.createElement('a');
    linkElement.setAttribute('href', dataUri);
    linkElement.setAttribute('download', nomeArquivo);
    linkElement.click();
    
    showNotification('Relatório exportado em JSON com sucesso!', 'success');
}

function exportarParaCSV(vendas) {
    // Cabeçalho do CSV
    let csv = 'Número Venda;Data;Operador;Método Pagamento;Subtotal;Desconto;Total;Itens\n';
    
    // Adicionar cada venda
    vendas.forEach(venda => {
        const itensTexto = venda.itens.map(item => 
            `${item.quantidade}x ${item.nome} (${formatCurrency(item.precoUnitario)})`
        ).join(' | ');
        
        csv += `${venda.numero};`;
        csv += `${formatarDataApenas(venda.data)};`;
        csv += `${venda.operador || 'Operador'};`;
        csv += `${venda.metodoPagamento};`;
        csv += `${venda.subtotal.toFixed(2)};`;
        csv += `${venda.desconto || 0};`;
        csv += `${venda.total.toFixed(2)};`;
        csv += `"${itensTexto}"\n`;
    });
    
    const dataUri = 'data:text/csv;charset=utf-8,'+ encodeURIComponent(csv);
    
    const nomeArquivo = `relatorio_vendas_${new Date().toISOString().slice(0,10)}.csv`;
    
    const linkElement = document.createElement('a');
    linkElement.setAttribute('href', dataUri);
    linkElement.setAttribute('download', nomeArquivo);
    linkElement.click();
    
    showNotification('Relatório exportado em CSV com sucesso!', 'success');
}

// =============================================
// CONFIGURAÇÃO DE EVENT LISTENERS
// =============================================

function configurarEventListeners() {
    // Filtros
    const btnFiltrar = document.getElementById('btnFiltrar');
    if (btnFiltrar) {
        btnFiltrar.addEventListener('click', aplicarFiltros);
    }
    
    const btnAtualizar = document.getElementById('btnAtualizar');
    if (btnAtualizar) {
        btnAtualizar.addEventListener('click', function() {
            carregarHistoricoVendas();
            aplicarFiltros();
            showNotification('Dados atualizados com sucesso!', 'success');
        });
    }
    
    // Exportação
    const btnExportarVendas = document.getElementById('btnExportarVendas');
    if (btnExportarVendas) {
        btnExportarVendas.addEventListener('click', abrirModalExportar);
    }
    
    const confirmarExportar = document.getElementById('confirmarExportar');
    if (confirmarExportar) {
        confirmarExportar.addEventListener('click', exportarRelatorio);
    }
    
    const cancelarExportar = document.getElementById('cancelarExportar');
    const closeModalExportar = document.getElementById('closeModalExportar');
    if (cancelarExportar) {
        cancelarExportar.addEventListener('click', function() {
            const modal = document.getElementById('modalExportar');
            if (modal) modal.style.display = 'none';
        });
    }
    if (closeModalExportar) {
        closeModalExportar.addEventListener('click', function() {
            const modal = document.getElementById('modalExportar');
            if (modal) modal.style.display = 'none';
        });
    }
    
    // Mudanças nos filtros
    const periodoVendas = document.getElementById('periodoVendas');
    if (periodoVendas) {
        periodoVendas.addEventListener('change', function() {
            const dataInicio = document.getElementById('dataInicio');
            const dataFim = document.getElementById('dataFim');
            
            if (this.value === 'personalizado') {
                dataInicio.disabled = false;
                dataFim.disabled = false;
            } else {
                dataInicio.disabled = true;
                dataFim.disabled = true;
                
                // Aplicar filtro automaticamente
                setTimeout(() => aplicarFiltros(), 100);
            }
        });
    }
    
    // Campos de data
    const dataInicio = document.getElementById('dataInicio');
    const dataFim = document.getElementById('dataFim');
    if (dataInicio && dataFim) {
        // Definir datas padrão (últimos 30 dias)
        const hoje = new Date();
        const trintaDiasAtras = new Date();
        trintaDiasAtras.setDate(hoje.getDate() - 30);
        
        dataInicio.value = trintaDiasAtras.toISOString().split('T')[0];
        dataFim.value = hoje.toISOString().split('T')[0];
        
        dataInicio.addEventListener('change', aplicarFiltros);
        dataFim.addEventListener('change', aplicarFiltros);
    }
    
    // Busca e ordenação
    const buscaVendas = document.getElementById('buscaVendas');
    if (buscaVendas) {
        let timeoutBusca;
        buscaVendas.addEventListener('input', function() {
            clearTimeout(timeoutBusca);
            timeoutBusca = setTimeout(() => aplicarFiltros(), 300);
        });
    }
    
    const ordenarVendas = document.getElementById('ordenarVendas');
    if (ordenarVendas) {
        ordenarVendas.addEventListener('change', function() {
            estadoVendas.ordenacao = this.value;
            aplicarFiltros();
        });
    }
    
    // Gráficos
    const tipoGraficoPizza = document.getElementById('tipoGraficoPizza');
    if (tipoGraficoPizza) {
        tipoGraficoPizza.addEventListener('change', atualizarGraficoPizza);
    }
    
    const tipoGraficoBarras = document.getElementById('tipoGraficoBarras');
    if (tipoGraficoBarras) {
        tipoGraficoBarras.addEventListener('change', atualizarGraficoBarras);
    }
    
    // Paginação
    const paginaAnterior = document.getElementById('paginaAnterior');
    const paginaProxima = document.getElementById('paginaProxima');
    
    if (paginaAnterior) {
        paginaAnterior.addEventListener('click', function() {
            if (estadoVendas.paginaAtual > 1) {
                estadoVendas.paginaAtual--;
                atualizarTabela();
            }
        });
    }
    
    if (paginaProxima) {
        paginaProxima.addEventListener('click', function() {
            const totalPaginas = Math.ceil(estadoVendas.filtradas.length / estadoVendas.itensPorPagina);
            if (estadoVendas.paginaAtual < totalPaginas) {
                estadoVendas.paginaAtual++;
                atualizarTabela();
            }
        });
    }
    
    // Fechar detalhes
    const btnFecharDetalhes = document.getElementById('btnFecharDetalhes');
    if (btnFecharDetalhes) {
        btnFecharDetalhes.addEventListener('click', function() {
            const container = document.getElementById('detalhesVendaContainer');
            container.style.display = 'none';
        });
    }
    
    // Exportação personalizada
    const periodoExportar = document.getElementById('periodoExportar');
    if (periodoExportar) {
        periodoExportar.addEventListener('change', function() {
            const camposPersonalizados = document.getElementById('camposPersonalizados');
            if (this.value === 'personalizado') {
                camposPersonalizados.style.display = 'block';
            } else {
                camposPersonalizados.style.display = 'none';
            }
        });
    }
}

// =============================================
// INICIALIZAÇÃO
// =============================================

document.addEventListener('DOMContentLoaded', function() {
    console.log('Inicializando sistema de relatórios de vendas...');
    
    // Carregar histórico
    carregarHistoricoVendas();
    
    // Configurar event listeners
    configurarEventListeners();
    
    // Aplicar filtros iniciais
    aplicarFiltros();
    
    // Configurar data inicial para o período "personalizado"
    const dataInicio = document.getElementById('dataInicio');
    const dataFim = document.getElementById('dataFim');
    if (dataInicio && dataFim) {
        const hoje = new Date();
        const trintaDiasAtras = new Date();
        trintaDiasAtras.setDate(hoje.getDate() - 30);
        
        dataInicio.value = trintaDiasAtras.toISOString().split('T')[0];
        dataFim.value = hoje.toISOString().split('T')[0];
    }
    
    console.log('✅ Sistema de relatórios de vendas inicializado!');
    showNotification('Relatórios de vendas carregados com sucesso!', 'success');
});

// =============================================
// EXPORTAÇÕES PARA USO GLOBAL
// =============================================

if (typeof window !== 'undefined') {
    window.verDetalhesVenda = verDetalhesVenda;
    window.imprimirVenda = imprimirVenda;
    window.aplicarFiltros = aplicarFiltros;
    window.abrirModalExportar = abrirModalExportar;
    window.exportarRelatorio = exportarRelatorio;
}