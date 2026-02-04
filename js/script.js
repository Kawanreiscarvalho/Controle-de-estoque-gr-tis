// =============================================
// CONFIGURAÇÃO DA APLICAÇÃO PDV - VENDAS
// =============================================

// NOTA: Este arquivo gerencia a página de vendas (index.html)
// Integração completa com o sistema de estoque (estoque.html)

// =============================================
// CONFIGURAÇÃO PARA FUTURA API
// =============================================
/*
const API_CONFIG = {
    BASE_URL: 'https://sua-api.com/api',
    ENDPOINTS: {
        PRODUTOS: '/produtos',
        VENDAS: '/vendas',
        ESTOQUE: '/estoque'
    },
    HEADERS: {
        'Content-Type': 'application/json',
        'Authorization': 'Bearer ' + localStorage.getItem('token')
    }
};
*/

// =============================================
// PRODUTOS - CARREGAMENTO DINÂMICO DO ESTOQUE
// =============================================

// Array de produtos (será carregado dinamicamente do estoque)
let sampleProducts = [];

// Função para carregar produtos do estoque (LOCALHOST)
function carregarProdutosDoEstoque() {
    try {
        // Tenta carregar do localStorage (dados do estoque)
        const produtosSalvos = localStorage.getItem('pdv_produtos');
        
        if (produtosSalvos) {
            sampleProducts = JSON.parse(produtosSalvos);
            console.log(`Carregados ${sampleProducts.length} produtos do estoque`);
            
            // Adiciona propriedade de estoque se não existir (para compatibilidade)
            sampleProducts = sampleProducts.map(produto => ({
                ...produto,
                quantidadeEstoque: produto.quantidadeEstoque || produto.quantidade || 0,
                preco: produto.price || produto.precoVenda || 0
            }));
        } else {
            // Fallback: produtos de exemplo (caso estoque esteja vazio)
            sampleProducts = [
                { 
                    id: 1, 
                    name: "Caderno 200 folhas", 
                    category: "Papelaria", 
                    price: 24.90, 
                    code: "PAP001", 
                    quantidadeEstoque: 45,
                    precoCompra: 12.50,
                    estoqueMinimo: 10
                },
                { 
                    id: 2, 
                    name: "Caneta esferográfica azul", 
                    category: "Papelaria", 
                    price: 2.50, 
                    code: "PAP002", 
                    quantidadeEstoque: 150,
                    precoCompra: 0.80,
                    estoqueMinimo: 50
                },
                { 
                    id: 3, 
                    name: "Mouse sem fio", 
                    category: "Eletrônicos", 
                    price: 89.90, 
                    code: "ELE001", 
                    quantidadeEstoque: 22,
                    precoCompra: 45.00,
                    estoqueMinimo: 5
                },
                { 
                    id: 4, 
                    name: "Teclado USB", 
                    category: "Eletrônicos", 
                    price: 129.90, 
                    code: "ELE002", 
                    quantidadeEstoque: 15,
                    precoCompra: 65.00,
                    estoqueMinimo: 5
                },
                { 
                    id: 5, 
                    name: "Fone de ouvido", 
                    category: "Eletrônicos", 
                    price: 79.90, 
                    code: "ELE003", 
                    quantidadeEstoque: 8,
                    precoCompra: 40.00,
                    estoqueMinimo: 5
                }
            ];
            
            console.log('Usando produtos de exemplo (estoque vazio)');
        }
        
        // Inicializar banco de dados local se necessário
        inicializarBancoLocal();
        
    } catch (error) {
        console.error('Erro ao carregar produtos:', error);
        showNotification('Erro ao carregar produtos do estoque!', 'error');
        sampleProducts = [];
    }
}

// Inicializar banco de dados local
function inicializarBancoLocal() {
    try {
        // Verificar se existe estoque
        let produtosEstoque = JSON.parse(localStorage.getItem('pdv_estoque_produtos'));
        
        if (!produtosEstoque || produtosEstoque.length === 0) {
            // Criar estoque inicial baseado nos produtos carregados
            produtosEstoque = sampleProducts.map(prod => ({
                id: prod.id,
                codigo: prod.code,
                nome: prod.name,
                categoria: prod.category.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").split(' ')[0].toLowerCase(),
                marca: null,
                precoCompra: prod.precoCompra || prod.price * 0.5,
                precoVenda: prod.price,
                quantidade: prod.quantidadeEstoque || 0,
                estoqueMinimo: prod.estoqueMinimo || 5,
                descricao: null,
                foto: null,
                dataCadastro: new Date().toISOString(),
                movimentacoes: []
            }));
            
            localStorage.setItem('pdv_estoque_produtos', JSON.stringify(produtosEstoque));
            console.log('Banco de dados local inicializado com', produtosEstoque.length, 'produtos');
        }
        
        // Verificar se existe histórico de vendas
        let historicoVendas = JSON.parse(localStorage.getItem('pdv_historico_vendas'));
        if (!historicoVendas) {
            historicoVendas = [];
            localStorage.setItem('pdv_historico_vendas', JSON.stringify(historicoVendas));
        }
        
    } catch (error) {
        console.error('Erro ao inicializar banco local:', error);
    }
}

// =============================================
// ESTADO ATUAL DA APLICAÇÃO DE VENDAS
// =============================================

let currentSale = {
    items: [],
    totalItems: 0,
    subtotal: 0,
    discount: 0,
    total: 0,
    paymentMethod: 'dinheiro',
    status: 'inactive',
    saleNumber: null,
    date: null,
    operator: 'Operador'
};

// =============================================
// ELEMENTOS DOM
// =============================================

// Variáveis globais para elementos DOM
let startSaleBox, saleModal, closeModal, cancelSale, confirmSale, productList, totalItemsEl;
let totalValueEl, subtotalValueEl, discountInput, productSearch, paymentOptions, addProductBtn;
let addProductModal, closeAddModal, cancelAdd, confirmAdd, payButton, currentSaleStatus;
let currentSaleItems, currentSaleValue, productSearchDropdown;

// Inicializar elementos DOM
function inicializarElementosDOM() {
    startSaleBox = document.getElementById('startSaleBox');
    saleModal = document.getElementById('saleModal');
    closeModal = document.getElementById('closeModal');
    cancelSale = document.getElementById('cancelSale');
    confirmSale = document.getElementById('confirmSale');
    productList = document.querySelector('.product-list');
    totalItemsEl = document.getElementById('totalItems');
    totalValueEl = document.getElementById('totalValue');
    subtotalValueEl = document.getElementById('subtotalValue');
    discountInput = document.getElementById('discountInput');
    productSearch = document.getElementById('productSearch');
    paymentOptions = document.querySelectorAll('.payment-option');
    addProductBtn = document.getElementById('addProduct');
    addProductModal = document.getElementById('addProductModal');
    closeAddModal = document.getElementById('closeAddModal');
    cancelAdd = document.getElementById('cancelAdd');
    confirmAdd = document.getElementById('confirmAdd');
    payButton = document.getElementById('payButton');
    currentSaleStatus = document.getElementById('currentSaleStatus');
    currentSaleItems = document.getElementById('currentSaleItems');
    currentSaleValue = document.getElementById('currentSaleValue');
}

// =============================================
// FUNÇÕES UTILITÁRIAS
// =============================================

function calcularTotais() {
    currentSale.totalItems = currentSale.items.reduce((total, item) => total + item.quantity, 0);
    currentSale.subtotal = currentSale.items.reduce((total, item) => total + (item.price * item.quantity), 0);
    
    // Aplicar desconto
    const valorDesconto = currentSale.subtotal * (currentSale.discount / 100);
    currentSale.total = currentSale.subtotal - valorDesconto;
    
    atualizarDisplay();
    atualizarStatusVenda();
}

function atualizarDisplay() {
    if (totalItemsEl) totalItemsEl.textContent = currentSale.totalItems;
    if (subtotalValueEl) subtotalValueEl.textContent = formatCurrency(currentSale.subtotal);
    if (totalValueEl) totalValueEl.textContent = formatCurrency(currentSale.total);
    
    // Atualizar campo de desconto
    if (discountInput) {
        discountInput.value = currentSale.discount;
    }
}

function atualizarStatusVenda() {
    if (currentSaleStatus) {
        if (currentSale.items.length === 0) {
            currentSaleStatus.textContent = 'Nenhuma venda ativa';
            currentSaleStatus.style.color = '#666';
        } else {
            currentSaleStatus.textContent = `${currentSale.items.length} ite${currentSale.items.length === 1 ? 'm' : 'ns'}`;
            currentSaleStatus.style.color = '#ff7b00';
        }
    }
    
    if (currentSaleItems) currentSaleItems.textContent = currentSale.totalItems;
    if (currentSaleValue) currentSaleValue.textContent = formatCurrency(currentSale.total);
    
    // Habilitar/desabilitar botão de pagar
    if (payButton) {
        payButton.disabled = currentSale.items.length === 0;
        payButton.style.opacity = currentSale.items.length === 0 ? '0.6' : '1';
        payButton.style.cursor = currentSale.items.length === 0 ? 'not-allowed' : 'pointer';
    }
}

// =============================================
// FUNÇÕES DE PRODUTOS COM VERIFICAÇÃO DE ESTOQUE
// =============================================

function renderizarListaProdutos() {
    if (!productList) return;
    
    productList.innerHTML = '';
    
    if (currentSale.items.length === 0) {
        productList.innerHTML = `
            <div class="empty-state">
                <i class="fas fa-shopping-cart" style="font-size: 48px; color: #ccc; margin-bottom: 15px;"></i>
                <p style="color: #666; text-align: center;">Nenhum produto adicionado</p>
                <p style="color: #888; font-size: 12px; text-align: center; margin-top: 10px;">
                    Digite o nome ou código na busca acima ou clique em "Adicionar Produto"
                </p>
            </div>
        `;
        return;
    }
    
    currentSale.items.forEach((item, index) => {
        const estoqueDisponivel = item.quantidadeEstoque || 999;
        const emFalta = item.quantity > estoqueDisponivel;
        
        const productEl = document.createElement('div');
        productEl.className = 'product-item';
        if (emFalta) {
            productEl.classList.add('estoque-insuficiente');
        }
        
        // Calcular total do item
        const totalItem = item.price * item.quantity;
        
        productEl.innerHTML = `
            <div class="product-info">
                <div class="product-header">
                    <h3>${item.name}</h3>
                    <span class="product-code">${item.code}</span>
                </div>
                <p class="product-category">${item.category}</p>
                <div class="product-details">
                    <div class="price-info">
                        <span class="unit-price">${formatCurrency(item.price)} un.</span>
                        <span class="item-total">${formatCurrency(totalItem)}</span>
                    </div>
                    <div class="stock-info ${emFalta ? 'low-stock' : ''}">
                        <i class="fas fa-box"></i> 
                        <span>Estoque: ${estoqueDisponivel} uni.</span>
                        ${emFalta ? '<span class="warning-icon">⚠️</span>' : ''}
                    </div>
                </div>
            </div>
            <div class="product-controls">
                <div class="quantity-control">
                    <button class="quantity-btn decrease" data-index="${index}" title="Diminuir quantidade">
                        <i class="fas fa-minus"></i>
                    </button>
                    <span class="quantity-display">${item.quantity}</span>
                    <button class="quantity-btn increase" data-index="${index}" title="Aumentar quantidade">
                        <i class="fas fa-plus"></i>
                    </button>
                </div>
                <button class="remove-btn" data-index="${index}" title="Remover produto">
                    <i class="fas fa-trash"></i> Remover
                </button>
            </div>
        `;
        
        productList.appendChild(productEl);
    });
    
    // Adicionar eventos aos botões
    document.querySelectorAll('.quantity-btn.decrease').forEach(btn => {
        btn.addEventListener('click', function() {
            const index = parseInt(this.dataset.index);
            diminuirQuantidade(index);
        });
    });
    
    document.querySelectorAll('.quantity-btn.increase').forEach(btn => {
        btn.addEventListener('click', function() {
            const index = parseInt(this.dataset.index);
            aumentarQuantidade(index);
        });
    });
    
    document.querySelectorAll('.remove-btn').forEach(btn => {
        btn.addEventListener('click', function() {
            const index = parseInt(this.dataset.index);
            removerProduto(index);
        });
    });
}

function adicionarProdutoAVenda(produto) {
    // Verifica se o produto tem estoque suficiente
    const estoqueDisponivel = produto.quantidadeEstoque || 999;
    
    // Encontrar item existente
    const existingItemIndex = currentSale.items.findIndex(item => item.id === produto.id);
    
    if (existingItemIndex !== -1) {
        // Verificar quantidade total se já existe
        const quantidadeAtual = currentSale.items[existingItemIndex].quantity;
        if (quantidadeAtual + 1 > estoqueDisponivel) {
            showNotification(`Estoque insuficiente para ${produto.name}! Disponível: ${estoqueDisponivel}`, 'warning');
            return false;
        }
        currentSale.items[existingItemIndex].quantity++;
    } else {
        // Verificar se há estoque para novo item
        if (1 > estoqueDisponivel) {
            showNotification(`Estoque insuficiente para ${produto.name}! Disponível: ${estoqueDisponivel}`, 'warning');
            return false;
        }
        
        currentSale.items.push({
            ...produto,
            quantity: 1
        });
    }
    
    calcularTotais();
    renderizarListaProdutos();
    
    // Efeito visual
    const items = document.querySelectorAll('.product-item');
    if (items.length > 0) {
        const lastItem = items[items.length - 1];
        lastItem.classList.add('pulse');
        setTimeout(() => lastItem.classList.remove('pulse'), 300);
    }
    
    showNotification(`${produto.name} adicionado à venda!`, 'success');
    
    // Limpar busca
    if (productSearch) productSearch.value = '';
    if (productSearchDropdown) productSearchDropdown.style.display = 'none';
    
    return true;
}

function removerProduto(index) {
    if (index < 0 || index >= currentSale.items.length) return;
    
    const productName = currentSale.items[index].name;
    currentSale.items.splice(index, 1);
    
    calcularTotais();
    renderizarListaProdutos();
    
    showNotification(`${productName} removido da venda!`, 'warning');
}

function aumentarQuantidade(index) {
    if (index < 0 || index >= currentSale.items.length) return;
    
    const produto = currentSale.items[index];
    const estoqueDisponivel = produto.quantidadeEstoque || 999;
    
    if (produto.quantity + 1 > estoqueDisponivel) {
        showNotification(`Estoque insuficiente! Disponível: ${estoqueDisponivel}`, 'warning');
        return;
    }
    
    currentSale.items[index].quantity++;
    calcularTotais();
    renderizarListaProdutos();
}

function diminuirQuantidade(index) {
    if (index < 0 || index >= currentSale.items.length) return;
    
    if (currentSale.items[index].quantity > 1) {
        currentSale.items[index].quantity--;
        calcularTotais();
        renderizarListaProdutos();
    } else {
        removerProduto(index);
    }
}

// =============================================
// FUNÇÕES DE VENDA COM ATUALIZAÇÃO DE ESTOQUE
// =============================================

function iniciarNovaVenda() {
    // Recarrega produtos do estoque (pode ter sido atualizado)
    carregarProdutosDoEstoque();
    
    // Resetar venda atual
    currentSale = {
        items: [],
        totalItems: 0,
        subtotal: 0,
        discount: 0,
        total: 0,
        paymentMethod: 'dinheiro',
        status: 'active',
        saleNumber: null,
        date: null,
        operator: 'Operador'
    };
    
    // Resetar seleção de pagamento
    if (paymentOptions) {
        paymentOptions.forEach(option => {
            if (option.dataset.method === 'dinheiro') {
                option.classList.add('active');
            } else {
                option.classList.remove('active');
            }
        });
    }
    
    // Resetar campo de desconto
    if (discountInput) {
        discountInput.value = '';
    }
    
    calcularTotais();
    renderizarListaProdutos();
    
    // Mostrar modal
    if (saleModal) {
        saleModal.style.display = 'flex';
        saleModal.classList.add('show');
    }
    
    // Focar no campo de busca
    setTimeout(() => {
        if (productSearch) {
            productSearch.focus();
        }
    }, 300);
    
    showNotification('Nova venda iniciada! Adicione produtos.', 'info');
}

function fecharModalVenda() {
    if (saleModal) {
        saleModal.style.display = 'none';
        saleModal.classList.remove('show');
    }
}

function cancelarVenda() {
    if (currentSale.items.length > 0) {
        if (!confirm('Deseja cancelar esta venda? Todos os itens serão removidos.')) {
            return;
        }
    }
    
    currentSale = {
        items: [],
        totalItems: 0,
        subtotal: 0,
        discount: 0,
        total: 0,
        paymentMethod: 'dinheiro',
        status: 'inactive',
        saleNumber: null,
        date: null,
        operator: 'Operador'
    };
    
    calcularTotais();
    renderizarListaProdutos();
    fecharModalVenda();
    
    showNotification('Venda cancelada!', 'warning');
}

function finalizarVenda() {
    if (currentSale.items.length === 0) {
        showNotification('Adicione produtos antes de finalizar a venda!', 'warning');
        return;
    }
    
    // Verificar estoque para todos os itens
    for (const item of currentSale.items) {
        const estoqueDisponivel = item.quantidadeEstoque || 999;
        if (item.quantity > estoqueDisponivel) {
            showNotification(`Estoque insuficiente para ${item.name}! Disponível: ${estoqueDisponivel}`, 'error');
            return;
        }
    }
    
    // Gerar número da venda
    const saleNumber = Math.floor(Math.random() * 9000) + 1000;
    const saleDate = new Date().toISOString();
    
    // Atualizar dados da venda
    currentSale.saleNumber = saleNumber;
    currentSale.date = saleDate;
    currentSale.status = 'finalizada';
    
    console.log('Finalizando venda:', currentSale);
    
    // Atualizar estoque
    const estoqueAtualizado = atualizarEstoqueAposVenda(currentSale.items);
    if (!estoqueAtualizado) {
        showNotification('Erro ao atualizar estoque! Venda não foi finalizada.', 'error');
        return;
    }
    
    // Salvar no histórico
    const numeroVenda = salvarVendaNoHistorico(currentSale);
    
    if (numeroVenda) {
        // Mostrar modal de confirmação
        mostrarConfirmacaoVenda(currentSale, numeroVenda);
        
        // Resetar venda atual
        currentSale = {
            items: [],
            totalItems: 0,
            subtotal: 0,
            discount: 0,
            total: 0,
            paymentMethod: 'dinheiro',
            status: 'inactive',
            saleNumber: null,
            date: null,
            operator: 'Operador'
        };
        
        atualizarStatusVenda();
        fecharModalVenda();
        
        // Atualizar produtos (estoque pode ter mudado)
        carregarProdutosDoEstoque();
    }
}

function mostrarConfirmacaoVenda(venda, numeroVenda) {
    // Criar modal de confirmação
    const modalHTML = `
        <div class="modal" id="confirmationModal" style="display: flex;">
            <div class="modal-content" style="max-width: 500px;">
                <div class="modal-header" style="background: linear-gradient(135deg, #48bb78, #38a169);">
                    <h2><i class="fas fa-check-circle"></i> VENDA FINALIZADA!</h2>
                    <button class="close-modal" onclick="document.getElementById('confirmationModal').style.display='none'">&times;</button>
                </div>
                <div class="modal-body">
                    <div class="confirmation-details">
                        <div class="confirmation-header">
                            <div class="confirmation-number">
                                <span>Venda #${numeroVenda}</span>
                            </div>
                            <div class="confirmation-date">
                                ${new Date(venda.date).toLocaleString('pt-BR')}
                            </div>
                        </div>
                        
                        <div class="confirmation-items">
                            <h3>Itens da Venda:</h3>
                            ${venda.items.map((item, index) => `
                                <div class="confirmation-item">
                                    <div class="item-info">
                                        <span class="item-name">${item.quantity}x ${item.name}</span>
                                        <span class="item-code">${item.code}</span>
                                    </div>
                                    <div class="item-total">${formatCurrency(item.price * item.quantity)}</div>
                                </div>
                            `).join('')}
                        </div>
                        
                        <div class="confirmation-totals">
                            <div class="total-row">
                                <span>Subtotal:</span>
                                <span>${formatCurrency(venda.subtotal)}</span>
                            </div>
                            ${venda.discount > 0 ? `
                                <div class="total-row discount">
                                    <span>Desconto (${venda.discount}%):</span>
                                    <span>-${formatCurrency(venda.subtotal * (venda.discount/100))}</span>
                                </div>
                            ` : ''}
                            <div class="total-row grand-total">
                                <span>TOTAL:</span>
                                <span>${formatCurrency(venda.total)}</span>
                            </div>
                        </div>
                        
                        <div class="confirmation-payment">
                            <div class="payment-method">
                                <i class="fas fa-credit-card"></i>
                                <span>Pagamento: ${venda.paymentMethod.toUpperCase()}</span>
                            </div>
                            <div class="operator">
                                <i class="fas fa-user"></i>
                                <span>Operador: ${venda.operator}</span>
                            </div>
                        </div>
                        
                        <div class="confirmation-actions">
                            <button class="btn-print" onclick="imprimirComprovante(${numeroVenda})">
                                <i class="fas fa-print"></i> Imprimir
                            </button>
                            <button class="btn-close" onclick="document.getElementById('confirmationModal').style.display='none'">
                                Fechar
                            </button>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    `;
    
    // Adicionar modal ao corpo
    const modalContainer = document.createElement('div');
    modalContainer.innerHTML = modalHTML;
    document.body.appendChild(modalContainer);
    
    // Mostrar notificação
    showNotification(`Venda #${numeroVenda} finalizada com sucesso! Total: ${formatCurrency(venda.total)}`, 'success');
}

function imprimirComprovante(numeroVenda) {
    // Implementar lógica de impressão
    alert(`Imprimindo comprovante da venda #${numeroVenda}`);
    
    // Por enquanto, apenas fechar o modal
    const modal = document.getElementById('confirmationModal');
    if (modal) modal.style.display = 'none';
}

// =============================================
// FUNÇÕES DE BUSCA DE PRODUTOS COM DROPDOWN
// =============================================

let timeoutBusca = null;
let resultadosBusca = [];

function buscarProdutos(termo) {
    const termoLower = termo.toLowerCase().trim();
    if (!termoLower || termoLower.length < 2) {
        resultadosBusca = [];
        mostrarDropdownBusca([]);
        return [];
    }
    
    const resultados = sampleProducts.filter(product => {
        return product.name.toLowerCase().includes(termoLower) ||
               product.code.toLowerCase().includes(termoLower) ||
               product.category.toLowerCase().includes(termoLower);
    });
    
    resultadosBusca = resultados;
    mostrarDropdownBusca(resultados);
    return resultados;
}

function mostrarDropdownBusca(produtos) {
    // Remover dropdown existente
    if (productSearchDropdown) {
        productSearchDropdown.remove();
    }
    
    if (!productSearch || produtos.length === 0) return;
    
    // Criar dropdown
    productSearchDropdown = document.createElement('div');
    productSearchDropdown.className = 'search-dropdown';
    productSearchDropdown.id = 'productSearchDropdown';
    
    produtos.forEach((produto, index) => {
        const item = document.createElement('div');
        item.className = 'search-dropdown-item';
        item.dataset.index = index;
        
        // Calcular status do estoque
        const estoque = produto.quantidadeEstoque || 0;
        const estoqueMinimo = produto.estoqueMinimo || 5;
        const statusEstoque = estoque === 0 ? 'esgotado' : 
                             estoque <= estoqueMinimo ? 'baixo' : 'normal';
        
        item.innerHTML = `
            <div class="search-item-main">
                <div class="search-item-name">${produto.name}</div>
                <div class="search-item-code">${produto.code}</div>
            </div>
            <div class="search-item-details">
                <span class="search-item-category">${produto.category}</span>
                <span class="search-item-price">${formatCurrency(produto.price)}</span>
                <span class="search-item-stock ${statusEstoque}">
                    ${estoque} ${estoque === 1 ? 'unidade' : 'unidades'}
                </span>
            </div>
        `;
        
        item.addEventListener('click', () => {
            adicionarProdutoAVenda(produto);
        });
        
        productSearchDropdown.appendChild(item);
    });
    
    // Posicionar dropdown
    const rect = productSearch.getBoundingClientRect();
    productSearchDropdown.style.position = 'fixed';
    productSearchDropdown.style.top = (rect.bottom + window.scrollY) + 'px';
    productSearchDropdown.style.left = (rect.left + window.scrollX) + 'px';
    productSearchDropdown.style.width = rect.width + 'px';
    productSearchDropdown.style.maxHeight = '300px';
    productSearchDropdown.style.overflowY = 'auto';
    productSearchDropdown.style.zIndex = '1000';
    
    document.body.appendChild(productSearchDropdown);
    
    // Fechar dropdown ao clicar fora
    document.addEventListener('click', function fecharDropdown(e) {
        if (!productSearch.contains(e.target) && 
            !productSearchDropdown.contains(e.target)) {
            if (productSearchDropdown) {
                productSearchDropdown.remove();
                productSearchDropdown = null;
            }
            document.removeEventListener('click', fecharDropdown);
        }
    });
}

// =============================================
// EVENT LISTENERS
// =============================================

function configurarEventListeners() {
    // Iniciar nova venda
    if (startSaleBox) {
        startSaleBox.addEventListener('click', iniciarNovaVenda);
    }
    
    // Fechar modal
    if (closeModal) {
        closeModal.addEventListener('click', fecharModalVenda);
    }
    
    // Cancelar venda
    if (cancelSale) {
        cancelSale.addEventListener('click', cancelarVenda);
    }
    
    // Confirmar venda
    if (confirmSale) {
        confirmSale.addEventListener('click', finalizarVenda);
    }
    
    // Botão de pagar na tela inicial
    if (payButton) {
        payButton.addEventListener('click', () => {
            if (currentSale.items.length > 0) {
                if (saleModal && saleModal.style.display !== 'flex') {
                    saleModal.style.display = 'flex';
                }
            } else {
                showNotification('Adicione produtos antes de pagar!', 'warning');
            }
        });
    }
    
    // Campo de desconto
    if (discountInput) {
        discountInput.addEventListener('input', function() {
            let valor = parseFloat(this.value) || 0;
            if (valor > 100) valor = 100;
            if (valor < 0) valor = 0;
            
            currentSale.discount = valor;
            calcularTotais();
        });
    }
    
    // Busca de produtos
    if (productSearch) {
        productSearch.addEventListener('input', function() {
            clearTimeout(timeoutBusca);
            timeoutBusca = setTimeout(() => {
                buscarProdutos(this.value);
            }, 300);
        });
        
        productSearch.addEventListener('keydown', function(e) {
            if (e.key === 'Enter') {
                e.preventDefault();
                const resultados = resultadosBusca;
                if (resultados.length > 0) {
                    adicionarProdutoAVenda(resultados[0]);
                    this.value = '';
                }
            } else if (e.key === 'Escape') {
                if (productSearchDropdown) {
                    productSearchDropdown.remove();
                    productSearchDropdown = null;
                }
            }
        });
    }
    
    // Métodos de pagamento
    if (paymentOptions) {
        paymentOptions.forEach(option => {
            option.addEventListener('click', function() {
                paymentOptions.forEach(opt => opt.classList.remove('active'));
                this.classList.add('active');
                currentSale.paymentMethod = this.dataset.method;
            });
        });
    }
    
    // Modal de adicionar produto personalizado
    if (addProductBtn) {
        addProductBtn.addEventListener('click', function() {
            if (addProductModal) {
                addProductModal.style.display = 'flex';
            }
        });
    }
    
    if (closeAddModal) {
        closeAddModal.addEventListener('click', function() {
            if (addProductModal) {
                addProductModal.style.display = 'none';
            }
        });
    }
    
    if (cancelAdd) {
        cancelAdd.addEventListener('click', function() {
            if (addProductModal) {
                addProductModal.style.display = 'none';
            }
        });
    }
    
    if (confirmAdd) {
        confirmAdd.addEventListener('click', function() {
            const name = document.getElementById('productName').value.trim();
            const price = parseFloat(document.getElementById('productPrice').value);
            const category = document.getElementById('productCategory').value;
            const quantity = parseInt(document.getElementById('productQuantity').value) || 1;
            
            if (!name || !price || price <= 0) {
                showNotification('Preencha todos os campos corretamente!', 'warning');
                return;
            }
            
            // Criar produto personalizado
            const newProduct = {
                id: Date.now(),
                name: name,
                price: price,
                category: category,
                code: `CUS${Date.now().toString().slice(-6)}`,
                quantidadeEstoque: 999,
                quantity: quantity
            };
            
            // Adicionar à venda
            for (let i = 0; i < quantity; i++) {
                adicionarProdutoAVenda({...newProduct, quantity: 1});
            }
            
            // Limpar formulário
            document.getElementById('productName').value = '';
            document.getElementById('productPrice').value = '';
            document.getElementById('productQuantity').value = '1';
            
            if (addProductModal) {
                addProductModal.style.display = 'none';
            }
            
            showNotification('Produto personalizado adicionado!', 'success');
        });
    }
    
    // Suporte a teclado
    document.addEventListener('keydown', function(e) {
        // F1 - Iniciar nova venda
        if (e.key === 'F1') {
            e.preventDefault();
            iniciarNovaVenda();
        }
        
        // F2 - Finalizar venda (se houver itens)
        if (e.key === 'F2' && currentSale.items.length > 0) {
            e.preventDefault();
            finalizarVenda();
        }
        
        // Ctrl+Enter - Adicionar produto da busca
        if (e.ctrlKey && e.key === 'Enter' && productSearch && productSearch.value.trim()) {
            e.preventDefault();
            const resultados = buscarProdutos(productSearch.value);
            if (resultados.length > 0) {
                adicionarProdutoAVenda(resultados[0]);
            }
        }
    });
}

// =============================================
// INICIALIZAÇÃO
// =============================================

document.addEventListener('DOMContentLoaded', function() {
    console.log('Inicializando sistema PDV...');
    
    // Inicializar elementos DOM
    inicializarElementosDOM();
    
    // Carregar produtos do estoque
    carregarProdutosDoEstoque();
    
    // Configurar event listeners
    configurarEventListeners();
    
    // Atualizar status inicial
    atualizarStatusVenda();
    
    // Verificar se há produtos disponíveis
    if (sampleProducts.length === 0) {
        showNotification('⚠️ Nenhum produto cadastrado no estoque. Use a página "Estoque" para cadastrar produtos.', 'warning');
    } else {
        console.log(`Sistema PDV pronto com ${sampleProducts.length} produtos carregados`);
        showNotification(`Sistema PDV carregado com ${sampleProducts.length} produtos`, 'info');
    }
    
    // Adicionar estilos dinâmicos
    const style = document.createElement('style');
    style.textContent = `
        .search-dropdown {
            background: white;
            border: 1px solid #ddd;
            border-radius: 8px;
            box-shadow: 0 4px 12px rgba(0,0,0,0.1);
            margin-top: 5px;
        }
        
        .search-dropdown-item {
            padding: 12px;
            border-bottom: 1px solid #eee;
            cursor: pointer;
            transition: background 0.2s;
        }
        
        .search-dropdown-item:hover {
            background: #f8f9fa;
        }
        
        .search-item-main {
            display: flex;
            justify-content: space-between;
            margin-bottom: 5px;
        }
        
        .search-item-name {
            font-weight: bold;
            color: #333;
        }
        
        .search-item-code {
            color: #666;
            font-size: 12px;
            background: #f0f0f0;
            padding: 2px 6px;
            border-radius: 4px;
        }
        
        .search-item-details {
            display: flex;
            gap: 10px;
            font-size: 12px;
            color: #666;
        }
        
        .search-item-category {
            color: #ff7b00;
        }
        
        .search-item-price {
            color: #48bb78;
            font-weight: bold;
        }
        
        .search-item-stock {
            padding: 1px 6px;
            border-radius: 4px;
            font-size: 11px;
        }
        
        .search-item-stock.normal {
            background: #e6fffa;
            color: #234e52;
        }
        
        .search-item-stock.baixo {
            background: #fffaf0;
            color: #744210;
        }
        
        .search-item-stock.esgotado {
            background: #fff5f5;
            color: #742a2a;
        }
        
        .estoque-insuficiente {
            border-left: 4px solid #ff4757 !important;
        }
        
        .stock-info.low-stock {
            color: #ff4757;
        }
        
        .warning-icon {
            margin-left: 5px;
        }
        
        .pulse {
            animation: pulse 0.3s ease-in-out;
        }
        
        @keyframes pulse {
            0% { transform: scale(1); }
            50% { transform: scale(1.02); }
            100% { transform: scale(1); }
        }
    `;
    document.head.appendChild(style);
});

// =============================================
// FUNÇÕES PARA INTEGRAÇÃO COM ESTOQUE.HTML
// =============================================

// Esta função é chamada automaticamente quando o estoque é atualizado
window.atualizarProdutosVendas = function() {
    console.log('Atualizando lista de produtos para vendas...');
    carregarProdutosDoEstoque();
    
    // Se houver uma venda em andamento, atualiza os itens também
    if (currentSale.status === 'active' && currentSale.items.length > 0) {
        // Atualiza informações de estoque nos produtos do carrinho
        currentSale.items.forEach(itemVenda => {
            const produtoAtualizado = sampleProducts.find(p => p.id === itemVenda.id);
            if (produtoAtualizado) {
                itemVenda.quantidadeEstoque = produtoAtualizado.quantidadeEstoque;
            }
        });
        
        // Recalcula totais e re-renderiza
        calcularTotais();
        renderizarListaProdutos();
    }
    
    showNotification('Lista de produtos atualizada do estoque!', 'info');
};

// =============================================
// EXPORTAÇÕES PARA USO EM OUTROS ARQUIVOS
// =============================================

// Para que o estoque.html possa chamar esta função
if (typeof window !== 'undefined') {
    window.iniciarNovaVenda = iniciarNovaVenda;
    window.finalizarVenda = finalizarVenda;
    window.carregarProdutosDoEstoque = carregarProdutosDoEstoque;
    window.atualizarProdutosVendas = window.atualizarProdutosVendas;
}