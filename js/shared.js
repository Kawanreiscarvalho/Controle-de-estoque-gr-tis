// =============================================
// shared.js - Funções compartilhadas entre páginas
// =============================================

// Atualizar data e hora em tempo real
function updateDateTime() {
    const now = new Date();
    const dateElements = document.querySelectorAll('#currentDate');
    const timeElements = document.querySelectorAll('#currentTime');
    
    if (dateElements.length > 0) {
        const dateStr = now.toLocaleDateString('pt-BR', {
            weekday: 'long',
            year: 'numeric',
            month: 'long',
            day: 'numeric'
        });
        
        dateElements.forEach(el => {
            el.textContent = dateStr.charAt(0).toUpperCase() + dateStr.slice(1);
        });
    }
    
    if (timeElements.length > 0) {
        const timeStr = now.toLocaleTimeString('pt-BR', {
            hour: '2-digit',
            minute: '2-digit',
            second: '2-digit'
        });
        
        timeElements.forEach(el => {
            el.textContent = timeStr;
        });
    }
}

// Formatação de moeda brasileira
function formatCurrency(value) {
    if (isNaN(value) || value === null || value === undefined) value = 0;
    return new Intl.NumberFormat('pt-BR', {
        style: 'currency',
        currency: 'BRL'
    }).format(value);
}

// Sistema de notificações toast
function showNotification(message, type = 'success', duration = 3000) {
    // Criar ou reutilizar elemento de notificação
    let notification = document.getElementById('pdvNotification');
    let notificationText = document.getElementById('pdvNotificationText');
    
    if (!notification) {
        notification = document.createElement('div');
        notification.id = 'pdvNotification';
        notification.className = 'notification';
        
        notificationText = document.createElement('span');
        notificationText.id = 'pdvNotificationText';
        notification.className = 'notification-content';
        notification.appendChild(notificationText);
        
        document.body.appendChild(notification);
    }
    
    // Configurar mensagem e tipo
    notificationText.textContent = message;
    notification.className = 'notification show';
    
    // Adicionar classe baseada no tipo
    const types = {
        'success': 'notification-success',
        'warning': 'notification-warning', 
        'error': 'notification-error',
        'info': 'notification-info'
    };
    
    if (types[type]) {
        notification.classList.add(types[type]);
    }
    
    // Remover após duração
    setTimeout(() => {
        notification.classList.remove('show');
        setTimeout(() => {
            notification.className = 'notification';
        }, 300);
    }, duration);
    
    // Permitir fechar ao clicar
    notification.onclick = function() {
        notification.classList.remove('show');
    };
}

// Função para mapear categorias
function getCategoriaNome(categoria) {
    const categorias = {
        'papelaria': 'Papelaria',
        'informatica': 'Informática',
        'eletronicos': 'Eletrônicos',
        'escritorio': 'Escritório',
        'acessorios': 'Acessórios',
        'outros': 'Outros'
    };
    return categorias[categoria] || categoria.charAt(0).toUpperCase() + categoria.slice(1);
}

// Carregar produtos do localStorage
function carregarProdutosParaVendas() {
    try {
        // Tentar carregar produtos do estoque
        const produtosEstoque = JSON.parse(localStorage.getItem('pdv_estoque_produtos')) || [];
        
        if (produtosEstoque.length > 0) {
            // Converter para formato de vendas
            const produtosParaVendas = produtosEstoque.map(p => ({
                id: p.id,
                name: p.nome,
                category: getCategoriaNome(p.categoria),
                price: p.precoVenda,
                code: p.codigo,
                quantidadeEstoque: p.quantidade,
                precoCompra: p.precoCompra,
                estoqueMinimo: p.estoqueMinimo,
                descricao: p.descricao
            }));
            
            // Salvar em pdv_produtos para acesso rápido
            localStorage.setItem('pdv_produtos', JSON.stringify(produtosParaVendas));
            return produtosParaVendas;
        }
        
        // Fallback para produtos de exemplo
        const produtosExemplo = [
            { id: 1, name: "Caderno 200 folhas", category: "Papelaria", price: 24.90, code: "PAP001", quantidadeEstoque: 45 },
            { id: 2, name: "Caneta esferográfica azul", category: "Papelaria", price: 2.50, code: "PAP002", quantidadeEstoque: 150 },
            { id: 3, name: "Mouse sem fio", category: "Eletrônicos", price: 89.90, code: "ELE001", quantidadeEstoque: 22 },
            { id: 4, name: "Teclado USB", category: "Eletrônicos", price: 129.90, code: "ELE002", quantidadeEstoque: 15 },
            { id: 5, name: "Fone de ouvido", category: "Eletrônicos", price: 79.90, code: "ELE003", quantidadeEstoque: 8 },
            { id: 6, name: "Papel A4 500 folhas", category: "Papelaria", price: 34.90, code: "PAP003", quantidadeEstoque: 20 },
            { id: 7, name: "Calculadora científica", category: "Eletrônicos", price: 149.90, code: "ELE004", quantidadeEstoque: 5 },
            { id: 8, name: "Carregador USB", category: "Eletrônicos", price: 39.90, code: "ELE005", quantidadeEstoque: 25 }
        ];
        
        localStorage.setItem('pdv_produtos', JSON.stringify(produtosExemplo));
        return produtosExemplo;
        
    } catch (error) {
        console.error('Erro ao carregar produtos:', error);
        showNotification('Erro ao carregar produtos do estoque!', 'error');
        return [];
    }
}

// Atualizar estoque após venda
function atualizarEstoqueAposVenda(itensVenda) {
    try {
        console.log('Atualizando estoque após venda:', itensVenda);
        
        // Carregar produtos do estoque atual
        let produtosEstoque = JSON.parse(localStorage.getItem('pdv_estoque_produtos')) || [];
        
        if (produtosEstoque.length === 0) {
            console.log('Estoque vazio, não foi possível atualizar');
            return false;
        }
        
        let atualizacoes = [];
        
        // Para cada item vendido, atualizar a quantidade
        itensVenda.forEach(itemVenda => {
            const produtoIndex = produtosEstoque.findIndex(p => p.id === itemVenda.id);
            
            if (produtoIndex !== -1) {
                const produto = produtosEstoque[produtoIndex];
                const quantidadeAnterior = produto.quantidade;
                const quantidadeVendida = itemVenda.quantity;
                
                // Verificar se há estoque suficiente
                if (quantidadeAnterior < quantidadeVendida) {
                    showNotification(`Estoque insuficiente para ${produto.nome}! Disponível: ${quantidadeAnterior}`, 'error');
                    return false;
                }
                
                // Atualizar quantidade
                produto.quantidade -= quantidadeVendida;
                
                // Adicionar movimentação ao histórico
                produto.movimentacoes = produto.movimentacoes || [];
                produto.movimentacoes.push({
                    data: new Date().toISOString(),
                    tipo: 'saida',
                    tipoMov: 'saida',
                    quantidade: quantidadeVendida,
                    quantidadeAnterior: quantidadeAnterior,
                    quantidadeAtual: produto.quantidade,
                    motivo: 'Venda PDV',
                    usuario: 'Operador',
                    precoUnitario: itemVenda.price,
                    total: itemVenda.price * quantidadeVendida
                });
                
                atualizacoes.push({
                    produto: produto.nome,
                    quantidadeVendida: quantidadeVendida,
                    novoEstoque: produto.quantidade
                });
                
                console.log(`Estoque atualizado: ${produto.nome} - ${quantidadeAnterior} → ${produto.quantidade}`);
            } else {
                console.warn(`Produto não encontrado no estoque: ${itemVenda.name} (ID: ${itemVenda.id})`);
            }
        });
        
        // Salvar estoque atualizado
        localStorage.setItem('pdv_estoque_produtos', JSON.stringify(produtosEstoque));
        
        // Atualizar também a lista de produtos para vendas
        const produtosParaVendas = produtosEstoque.map(p => ({
            id: p.id,
            name: p.nome,
            category: getCategoriaNome(p.categoria),
            price: p.precoVenda,
            code: p.codigo,
            quantidadeEstoque: p.quantidade,
            precoCompra: p.precoCompra,
            estoqueMinimo: p.estoqueMinimo,
            descricao: p.descricao
        }));
        
        localStorage.setItem('pdv_produtos', JSON.stringify(produtosParaVendas));
        
        // Log de atualizações
        console.log('Resumo das atualizações de estoque:', atualizacoes);
        showNotification(`Estoque atualizado para ${atualizacoes.length} produto(s)`, 'success');
        
        return true;
        
    } catch (error) {
        console.error('Erro ao atualizar estoque:', error);
        showNotification('Erro ao atualizar estoque após venda!', 'error');
        return false;
    }
}

// Salvar venda no histórico
function salvarVendaNoHistorico(vendaData) {
    try {
        // Carregar histórico existente
        const historicoVendas = JSON.parse(localStorage.getItem('pdv_historico_vendas')) || [];
        
        // Formatar dados da venda para histórico
        const vendaHistorico = {
            id: Date.now(),
            numero: vendaData.saleNumber || Math.floor(Math.random() * 10000) + 1,
            data: vendaData.date || new Date().toISOString(),
            itens: vendaData.items.map(item => ({
                id: item.id,
                nome: item.name,
                categoria: item.category,
                quantidade: item.quantity,
                precoUnitario: item.price,
                total: item.price * item.quantity,
                codigo: item.code
            })),
            subtotal: vendaData.subtotal || 0,
            desconto: vendaData.discount || 0,
            total: vendaData.total || 0,
            metodoPagamento: vendaData.paymentMethod || 'dinheiro',
            operador: vendaData.operator || 'Operador',
            valorDesconto: (vendaData.subtotal * (vendaData.discount || 0)) / 100
        };
        
        // Adicionar ao histórico
        historicoVendas.push(vendaHistorico);
        
        // Ordenar por data (mais recente primeiro)
        historicoVendas.sort((a, b) => new Date(b.data) - new Date(a.data));
        
        // Limitar histórico (mantém últimos 1000 registros)
        if (historicoVendas.length > 1000) {
            historicoVendas.splice(1000);
        }
        
        // Salvar histórico
        localStorage.setItem('pdv_historico_vendas', JSON.stringify(historicoVendas));
        
        console.log(`Venda #${vendaHistorico.numero} salva no histórico com ${vendaHistorico.itens.length} itens`);
        
        // Gerar comprovante em formato de texto
        const comprovante = gerarComprovanteVenda(vendaHistorico);
        console.log('Comprovante gerado:', comprovante);
        
        return vendaHistorico.numero;
        
    } catch (error) {
        console.error('Erro ao salvar venda no histórico:', error);
        showNotification('Erro ao salvar histórico da venda!', 'error');
        return null;
    }
}

// Gerar comprovante de venda
function gerarComprovanteVenda(venda) {
    const dataFormatada = new Date(venda.data).toLocaleString('pt-BR');
    
    let comprovante = `================================\n`;
    comprovante += `      COMPROVANTE DE VENDA      \n`;
    comprovante += `================================\n`;
    comprovante += `Número: #${venda.numero}\n`;
    comprovante += `Data: ${dataFormatada}\n`;
    comprovante += `Operador: ${venda.operador}\n`;
    comprovante += `================================\n`;
    comprovante += `ITENS:\n`;
    
    venda.itens.forEach((item, index) => {
        comprovante += `${index + 1}. ${item.quantidade}x ${item.nome}\n`;
        comprovante += `   Cód: ${item.codigo} - ${formatCurrency(item.precoUnitario)} un.\n`;
        comprovante += `   Total: ${formatCurrency(item.total)}\n`;
    });
    
    comprovante += `================================\n`;
    comprovante += `Subtotal: ${formatCurrency(venda.subtotal)}\n`;
    
    if (venda.desconto > 0) {
        comprovante += `Desconto (${venda.desconto}%): -${formatCurrency(venda.valorDesconto)}\n`;
    }
    
    comprovante += `TOTAL: ${formatCurrency(venda.total)}\n`;
    comprovante += `Pagamento: ${venda.metodoPagamento.toUpperCase()}\n`;
    comprovante += `================================\n`;
    comprovante += `        PDV - Papelaria        \n`;
    comprovante += `      & Eletrônicos           \n`;
    comprovante += `================================\n`;
    
    return comprovante;
}

// Gerar relatório de vendas por categoria
function gerarRelatorioVendasPorCategoria() {
    try {
        const historicoVendas = JSON.parse(localStorage.getItem('pdv_historico_vendas')) || [];
        const produtosEstoque = JSON.parse(localStorage.getItem('pdv_estoque_produtos')) || [];
        
        const relatorio = {
            categorias: {},
            totalVendas: 0,
            totalValor: 0,
            periodo: 'geral'
        };
        
        // Processar todas as vendas
        historicoVendas.forEach(venda => {
            if (venda.itens && Array.isArray(venda.itens)) {
                venda.itens.forEach(item => {
                    // Encontrar categoria do produto
                    let categoria = item.categoria;
                    
                    // Se não tiver categoria no item, buscar no estoque
                    if (!categoria) {
                        const produtoEstoque = produtosEstoque.find(p => p.id === item.id);
                        if (produtoEstoque) {
                            categoria = getCategoriaNome(produtoEstoque.categoria);
                        }
                    }
                    
                    categoria = categoria || 'Outros';
                    
                    // Inicializar categoria se não existir
                    if (!relatorio.categorias[categoria]) {
                        relatorio.categorias[categoria] = {
                            quantidade: 0,
                            valor: 0,
                            produtos: {}
                        };
                    }
                    
                    // Atualizar dados da categoria
                    relatorio.categorias[categoria].quantidade += item.quantidade;
                    relatorio.categorias[categoria].valor += item.total;
                    
                    // Atualizar dados do produto específico
                    if (!relatorio.categorias[categoria].produtos[item.nome]) {
                        relatorio.categorias[categoria].produtos[item.nome] = {
                            quantidade: 0,
                            valor: 0
                        };
                    }
                    
                    relatorio.categorias[categoria].produtos[item.nome].quantidade += item.quantidade;
                    relatorio.categorias[categoria].produtos[item.nome].valor += item.total;
                    
                    // Totais gerais
                    relatorio.totalVendas += item.quantidade;
                    relatorio.totalValor += item.total;
                });
            }
        });
        
        return relatorio;
        
    } catch (error) {
        console.error('Erro ao gerar relatório de vendas:', error);
        return null;
    }
}

// Função para exportar dados
function exportarDadosParaJSON(nomeArquivo, dados) {
    try {
        const dataStr = JSON.stringify(dados, null, 2);
        const dataUri = 'data:application/json;charset=utf-8,'+ encodeURIComponent(dataStr);
        
        const linkElement = document.createElement('a');
        linkElement.setAttribute('href', dataUri);
        linkElement.setAttribute('download', nomeArquivo);
        document.body.appendChild(linkElement);
        linkElement.click();
        document.body.removeChild(linkElement);
        
        return true;
    } catch (error) {
        console.error('Erro ao exportar dados:', error);
        return false;
    }
}

// Inicializar data/hora em todas as páginas
document.addEventListener('DOMContentLoaded', function() {
    // Atualizar data/hora inicial
    updateDateTime();
    
    // Atualizar a cada segundo
    setInterval(updateDateTime, 1000);
    
    // Configurar navegação ativa
    const currentPage = window.location.pathname.split('/').pop();
    const navItems = document.querySelectorAll('.nav-item');
    
    navItems.forEach(item => {
        const href = item.getAttribute('href');
        if (href === currentPage || (currentPage === '' && href === 'index.html')) {
            item.classList.add('active');
        } else {
            item.classList.remove('active');
        }
        
        // Adicionar efeito de clique
        item.addEventListener('click', function(e) {
            // Se não for link válido, prevenir comportamento padrão
            if (href === '#' || !href) {
                e.preventDefault();
            }
            
            // Atualizar navegação ativa
            navItems.forEach(nav => nav.classList.remove('active'));
            this.classList.add('active');
        });
    });
    
    // Configurar botões de fechar modal
    document.querySelectorAll('.close-modal').forEach(btn => {
        btn.addEventListener('click', function() {
            const modal = this.closest('.modal');
            if (modal) {
                modal.style.display = 'none';
            }
        });
    });
    
    // Fechar modais ao clicar fora
    document.querySelectorAll('.modal').forEach(modal => {
        modal.addEventListener('click', function(e) {
            if (e.target === this) {
                this.style.display = 'none';
            }
        });
    });
    
    // Adicionar suporte a teclado
    document.addEventListener('keydown', function(e) {
        // ESC fecha modais abertos
        if (e.key === 'Escape') {
            document.querySelectorAll('.modal').forEach(modal => {
                if (modal.style.display === 'flex') {
                    modal.style.display = 'none';
                }
            });
        }
    });
});

// Exportar funções para uso global
if (typeof window !== 'undefined') {
    window.updateDateTime = updateDateTime;
    window.formatCurrency = formatCurrency;
    window.showNotification = showNotification;
    window.getCategoriaNome = getCategoriaNome;
    window.carregarProdutosParaVendas = carregarProdutosParaVendas;
    window.atualizarEstoqueAposVenda = atualizarEstoqueAposVenda;
    window.salvarVendaNoHistorico = salvarVendaNoHistorico;
    window.gerarComprovanteVenda = gerarComprovanteVenda;
    window.gerarRelatorioVendasPorCategoria = gerarRelatorioVendasPorCategoria;
    window.exportarDadosParaJSON = exportarDadosParaJSON;
}