// =============================================
// CONFIGURAÇÃO DO SISTEMA DE ESTOQUE
// =============================================

// Dados de exemplo para produtos
let produtosEstoque = JSON.parse(localStorage.getItem('pdv_estoque_produtos')) || [
    {
        id: 1,
        codigo: "PAP001",
        nome: "Caderno 200 folhas",
        categoria: "papelaria",
        marca: "Tilibra",
        precoCompra: 12.50,
        precoVenda: 24.90,
        quantidade: 45,
        estoqueMinimo: 10,
        descricao: "Caderno universitário capa dura",
        foto: null,
        dataCadastro: new Date().toISOString(),
        movimentacoes: []
    },
    {
        id: 2,
        codigo: "INF001",
        nome: "Mouse sem fio",
        categoria: "informatica",
        marca: "Logitech",
        precoCompra: 45.00,
        precoVenda: 89.90,
        quantidade: 22,
        estoqueMinimo: 5,
        descricao: "Mouse óptico USB 2.4GHz",
        foto: null,
        dataCadastro: new Date().toISOString(),
        movimentacoes: []
    },
    {
        id: 3,
        codigo: "ELE001",
        nome: "Fone de ouvido",
        categoria: "eletronicos",
        marca: "JBL",
        precoCompra: 40.00,
        precoVenda: 79.90,
        quantidade: 8,
        estoqueMinimo: 5,
        descricao: "Fone Bluetooth com microfone",
        foto: null,
        dataCadastro: new Date().toISOString(),
        movimentacoes: []
    },
    {
        id: 4,
        codigo: "PAP002",
        nome: "Caneta esferográfica",
        categoria: "papelaria",
        marca: "Bic",
        precoCompra: 0.80,
        precoVenda: 2.50,
        quantidade: 150,
        estoqueMinimo: 50,
        descricao: "Caneta azul ponta fina",
        foto: null,
        dataCadastro: new Date().toISOString(),
        movimentacoes: []
    },
    {
        id: 5,
        codigo: "INF002",
        nome: "Teclado USB",
        categoria: "informatica",
        marca: "Microsoft",
        precoCompra: 65.00,
        precoVenda: 129.90,
        quantidade: 15,
        estoqueMinimo: 5,
        descricao: "Teclado multimídia ABNT2",
        foto: null,
        dataCadastro: new Date().toISOString(),
        movimentacoes: []
    }
];

// Estado atual
let currentProductId = produtosEstoque.length > 0 ? Math.max(...produtosEstoque.map(p => p.id)) + 1 : 1;
let categoriaChart = null;

// =============================================
// FUNÇÕES UTILITÁRIAS
// =============================================

function gerarCodigoProduto(categoria) {
    const prefixos = {
        'papelaria': 'PAP',
        'informatica': 'INF',
        'eletronicos': 'ELE',
        'escritorio': 'ESC',
        'acessorios': 'ACS',
        'outros': 'OUT'
    };
    
    const prefixo = prefixos[categoria] || 'PRO';
    
    // Encontrar o próximo número para esta categoria
    const produtosMesmaCategoria = produtosEstoque.filter(p => p.codigo.startsWith(prefixo));
    const numeros = produtosMesmaCategoria.map(p => {
        const num = p.codigo.replace(prefixo, '');
        return parseInt(num) || 0;
    });
    
    const proximoNumero = numeros.length > 0 ? Math.max(...numeros) + 1 : 1;
    const numeroFormatado = proximoNumero.toString().padStart(3, '0');
    
    return `${prefixo}${numeroFormatado}`;
}

function salvarProdutos() {
    try {
        // CORREÇÃO 2: Garantir que os dados são sempre salvos
        localStorage.setItem('pdv_estoque_produtos', JSON.stringify(produtosEstoque));
        
        // Extrair apenas os dados necessários para as vendas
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
        
        console.log('✅ Produtos salvos no localStorage:', produtosEstoque.length);
        
        // 🔥 ATUALIZAR A PÁGINA DE VENDAS SE ESTIVER ABERTA
        if (typeof window.atualizarProdutosVendas === 'function') {
            window.atualizarProdutosVendas();
        }
        
        return true;
    } catch (error) {
        console.error('❌ Erro ao salvar produtos:', error);
        return false;
    }
}

function getStatusEstoque(quantidade, estoqueMinimo) {
    if (quantidade === 0) return 'esgotado';
    if (quantidade <= estoqueMinimo * 0.3) return 'critico';
    if (quantidade <= estoqueMinimo) return 'baixo';
    return 'normal';
}

function getStatusTexto(quantidade, estoqueMinimo) {
    const status = getStatusEstoque(quantidade, estoqueMinimo);
    const textos = {
        'esgotado': 'ESGOTADO 🔴',
        'critico': 'CRÍTICO 🟡', 
        'baixo': 'BAIXO 🟠',
        'normal': 'NORMAL ✅'
    };
    return textos[status] || 'NORMAL';
}

function getStatusCor(quantidade, estoqueMinimo) {
    const status = getStatusEstoque(quantidade, estoqueMinimo);
    const cores = {
        'esgotado': '#fc8181',
        'critico': '#f6ad55',
        'baixo': '#f6e05e',
        'normal': '#48bb78'
    };
    return cores[status] || '#48bb78';
}

// =============================================
// FUNÇÕES DE CARREGAMENTO E RENDERIZAÇÃO
// =============================================

function carregarProdutos(filtro = '', categoria = '', status = '') {
    let produtosFiltrados = [...produtosEstoque];
    
    // Aplicar filtro de busca
    if (filtro) {
        const termo = filtro.toLowerCase();
        produtosFiltrados = produtosFiltrados.filter(p => 
            p.nome.toLowerCase().includes(termo) ||
            p.codigo.toLowerCase().includes(termo) ||
            p.categoria.toLowerCase().includes(termo) ||
            (p.marca && p.marca.toLowerCase().includes(termo))
        );
    }
    
    // Aplicar filtro de categoria
    if (categoria) {
        produtosFiltrados = produtosFiltrados.filter(p => p.categoria === categoria);
    }
    
    // Aplicar filtro de status
    if (status) {
        produtosFiltrados = produtosFiltrados.filter(p => {
            const statusProduto = getStatusEstoque(p.quantidade, p.estoqueMinimo);
            return statusProduto === status;
        });
    }
    
    renderizarProdutos(produtosFiltrados);
    atualizarResumo(produtosFiltrados);
}

function renderizarProdutos(produtos) {
    const listaEstoqueDiv = document.getElementById('listaEstoque');
    if (!listaEstoqueDiv) return;
    
    listaEstoqueDiv.innerHTML = '';
    
    if (produtos.length === 0) {
        listaEstoqueDiv.innerHTML = `
            <div class="empty-state" style="grid-column: 1 / -1; text-align: center; padding: 40px; color: #a0aec0;">
                <i class="fas fa-box-open" style="font-size: 48px; margin-bottom: 15px;"></i>
                <h3 style="margin-bottom: 10px;">Nenhum produto encontrado</h3>
                <p>Tente ajustar os filtros ou cadastrar um novo produto.</p>
            </div>
        `;
        return;
    }
    
    produtos.forEach(produto => {
        const status = getStatusEstoque(produto.quantidade, produto.estoqueMinimo);
        const statusTexto = getStatusTexto(produto.quantidade, produto.estoqueMinimo);
        const statusCor = getStatusCor(produto.quantidade, produto.estoqueMinimo);
        
        const produtoEl = document.createElement('div');
        produtoEl.className = `produto-card ${status !== 'normal' ? `estoque-${status}` : ''}`;
        produtoEl.dataset.id = produto.id;
        
        produtoEl.innerHTML = `
            <div class="produto-imagem">
                ${produto.foto ? 
                    `<img src="${produto.foto}" alt="${produto.nome}">` : 
                    `<i class="fas fa-box"></i>`
                }
                <div class="produto-status" style="background: ${statusCor};">
                    ${statusTexto}
                </div>
            </div>
            <div class="produto-info">
                <div class="produto-header">
                    <span class="produto-codigo">${produto.codigo}</span>
                    <span class="produto-categoria">${getCategoriaNome(produto.categoria)}</span>
                </div>
                <h3 class="produto-nome">${produto.nome}</h3>
                ${produto.marca ? `<div class="produto-marca"><i class="fas fa-industry"></i> ${produto.marca}</div>` : ''}
                
                <div class="produto-detalhes">
                    <div class="produto-precos">
                        <div class="preco-info">
                            <span class="preco-label">Preço Venda:</span>
                            <span class="preco-venda">${formatCurrency(produto.precoVenda)}</span>
                        </div>
                        <div class="preco-info">
                            <span class="preco-label">Preço Compra:</span>
                            <span class="preco-compra">${formatCurrency(produto.precoCompra)}</span>
                        </div>
                    </div>
                    
                    <div class="produto-estoque">
                        <div class="estoque-info">
                            <span class="estoque-label">Estoque Atual:</span>
                            <span class="estoque-quantidade" style="color: ${statusCor}">
                                ${produto.quantidade} unidades
                            </span>
                        </div>
                        <div class="estoque-info">
                            <span class="estoque-label">Estoque Mínimo:</span>
                            <span class="estoque-minimo">${produto.estoqueMinimo} unidades</span>
                        </div>
                    </div>
                </div>
                
                <div class="produto-acoes">
                    <button class="btn-acao btn-visualizar" data-id="${produto.id}" title="Visualizar detalhes">
                        <i class="fas fa-eye"></i> Ver
                    </button>
                    <button class="btn-acao btn-editar" data-id="${produto.id}" title="Editar produto">
                        <i class="fas fa-edit"></i> Editar
                    </button>
                    <button class="btn-acao btn-excluir" data-id="${produto.id}" title="Excluir produto">
                        <i class="fas fa-trash"></i> Excluir
                    </button>
                </div>
            </div>
        `;
        
        listaEstoqueDiv.appendChild(produtoEl);
    });
    
    // Adicionar eventos aos botões
    document.querySelectorAll('.btn-visualizar').forEach(btn => {
        btn.addEventListener('click', function() {
            const id = parseInt(this.dataset.id);
            visualizarProduto(id);
        });
    });
    
    document.querySelectorAll('.btn-editar').forEach(btn => {
        btn.addEventListener('click', function() {
            const id = parseInt(this.dataset.id);
            abrirModalEditar(id);
        });
    });
    
    document.querySelectorAll('.btn-excluir').forEach(btn => {
        btn.addEventListener('click', function() {
            const id = parseInt(this.dataset.id);
            excluirProduto(id);
        });
    });
}

function atualizarResumo(produtos) {
    const totalProdutosSpan = document.getElementById('totalProdutos');
    const valorTotalEstoqueSpan = document.getElementById('valorTotalEstoque');
    const estoqueBaixoSpan = document.getElementById('estoqueBaixo');
    
    if (totalProdutosSpan) totalProdutosSpan.textContent = produtos.length;
    
    if (valorTotalEstoqueSpan) {
        const valorTotal = produtos.reduce((total, p) => total + (p.precoVenda * p.quantidade), 0);
        valorTotalEstoqueSpan.textContent = formatCurrency(valorTotal);
    }
    
    if (estoqueBaixoSpan) {
        const estoqueBaixoCount = produtos.filter(p => {
            const status = getStatusEstoque(p.quantidade, p.estoqueMinimo);
            return status === 'baixo' || status === 'critico' || status === 'esgotado';
        }).length;
        
        estoqueBaixoSpan.textContent = estoqueBaixoCount;
        estoqueBaixoSpan.className = 'resumo-value';
        
        if (estoqueBaixoCount > 0) {
            estoqueBaixoSpan.classList.add('alerta');
        }
    }
}

// =============================================
// FUNÇÕES DE CADASTRO DE PRODUTOS
// =============================================

function cadastrarProduto() {
    const produtoCodigo = document.getElementById('produtoCodigo');
    const produtoNome = document.getElementById('produtoNome');
    const produtoCategoria = document.getElementById('produtoCategoria');
    const produtoPrecoVenda = document.getElementById('produtoPrecoVenda');
    const produtoQuantidade = document.getElementById('produtoQuantidade');
    
    // Validar campos obrigatórios
    if (!produtoCodigo.value.trim()) {
        showNotification('Informe o código do produto!', 'warning');
        produtoCodigo.focus();
        return;
    }
    
    if (!produtoNome.value.trim()) {
        showNotification('Informe o nome do produto!', 'warning');
        produtoNome.focus();
        return;
    }
    
    if (!produtoCategoria.value) {
        showNotification('Selecione uma categoria!', 'warning');
        produtoCategoria.focus();
        return;
    }
    
    const precoVenda = parseFloat(produtoPrecoVenda.value);
    if (!precoVenda || precoVenda <= 0) {
        showNotification('Informe um preço de venda válido!', 'warning');
        produtoPrecoVenda.focus();
        return;
    }
    
    const quantidade = parseInt(produtoQuantidade.value);
    if (quantidade < 0 || isNaN(quantidade)) {
        showNotification('Informe uma quantidade válida!', 'warning');
        produtoQuantidade.focus();
        return;
    }
    
    // Verificar se código já existe
    if (produtosEstoque.some(p => p.codigo === produtoCodigo.value.trim())) {
        showNotification('Código já cadastrado! Use um código diferente.', 'warning');
        produtoCodigo.focus();
        return;
    }
    
    // Obter foto (se houver)
    const fotoProdutoInput = document.getElementById('fotoProduto');
    let fotoBase64 = null;
    
    if (fotoProdutoInput.files && fotoProdutoInput.files[0]) {
        const reader = new FileReader();
        reader.onload = function(e) {
            fotoBase64 = e.target.result;
            finalizarCadastro(fotoBase64);
        };
        reader.readAsDataURL(fotoProdutoInput.files[0]);
    } else {
        finalizarCadastro(null);
    }
    
    function finalizarCadastro(foto) {
        const novoProduto = {
            id: currentProductId++,
            codigo: produtoCodigo.value.trim(),
            nome: produtoNome.value.trim(),
            categoria: produtoCategoria.value,
            marca: document.getElementById('produtoMarca').value.trim() || null,
            precoCompra: parseFloat(document.getElementById('produtoPrecoCompra').value) || 0,
            precoVenda: precoVenda,
            quantidade: quantidade,
            estoqueMinimo: parseInt(document.getElementById('produtoEstoqueMinimo').value) || 5,
            descricao: document.getElementById('produtoDescricao').value.trim() || null,
            foto: foto,
            dataCadastro: new Date().toISOString(),
            movimentacoes: []
        };
        
        // Registrar entrada inicial
        if (novoProduto.quantidade > 0) {
            novoProduto.movimentacoes.push({
                data: new Date().toISOString(),
                tipo: 'entrada',
                tipoMov: 'entrada',
                quantidade: novoProduto.quantidade,
                motivo: 'Cadastro inicial no sistema',
                usuario: 'Administrador',
                precoUnitario: novoProduto.precoVenda,
                total: novoProduto.precoVenda * novoProduto.quantidade
            });
        }
        
        produtosEstoque.push(novoProduto);
        
        // CORREÇÃO 1: Salvar produtos e mostrar confirmação IMEDIATA
        if (salvarProdutos()) {
            // CORREÇÃO 1: Limpar formulário
            limparFormulario();
            
            // CORREÇÃO 1: Mostrar confirmação imediata
            showNotification(`✅ Produto "${novoProduto.nome}" cadastrado com sucesso!`, 'success');
            
            // Atualizar lista de produtos
            carregarProdutos();
            
            // Atualizar resumo
            atualizarResumo(produtosEstoque);
            
            // CORREÇÃO 3: Animar o card do produto recém-cadastrado
            setTimeout(() => {
                const produtoCard = document.querySelector(`.produto-card[data-id="${novoProduto.id}"]`);
                if (produtoCard) {
                    produtoCard.classList.add('pulse-animation');
                    produtoCard.style.boxShadow = '0 0 20px rgba(72, 187, 120, 0.4)';
                    
                    setTimeout(() => {
                        produtoCard.classList.remove('pulse-animation');
                        produtoCard.style.boxShadow = '';
                    }, 2000);
                }
            }, 500);
            
        } else {
            showNotification('Erro ao salvar produto!', 'error');
        }
    }
}

function limparFormulario() {
    const fotoPreview = document.getElementById('fotoPreview');
    if (fotoPreview) {
        fotoPreview.innerHTML = '<i class="fas fa-image"></i><span>Preview da Imagem</span>';
    }
    
    const fotoProdutoInput = document.getElementById('fotoProduto');
    if (fotoProdutoInput) fotoProdutoInput.value = '';
    
    const produtoCodigo = document.getElementById('produtoCodigo');
    if (produtoCodigo) produtoCodigo.value = '';
    
    const produtoNome = document.getElementById('produtoNome');
    if (produtoNome) produtoNome.value = '';
    
    const produtoCategoria = document.getElementById('produtoCategoria');
    if (produtoCategoria) produtoCategoria.value = '';
    
    const produtoMarca = document.getElementById('produtoMarca');
    if (produtoMarca) produtoMarca.value = '';
    
    const produtoPrecoCompra = document.getElementById('produtoPrecoCompra');
    if (produtoPrecoCompra) produtoPrecoCompra.value = '';
    
    const produtoPrecoVenda = document.getElementById('produtoPrecoVenda');
    if (produtoPrecoVenda) produtoPrecoVenda.value = '';
    
    const produtoQuantidade = document.getElementById('produtoQuantidade');
    if (produtoQuantidade) produtoQuantidade.value = '0';
    
    const produtoEstoqueMinimo = document.getElementById('produtoEstoqueMinimo');
    if (produtoEstoqueMinimo) produtoEstoqueMinimo.value = '5';
    
    const produtoDescricao = document.getElementById('produtoDescricao');
    if (produtoDescricao) produtoDescricao.value = '';
    
    const produtoNomeInput = document.getElementById('produtoNome');
    if (produtoNomeInput) produtoNomeInput.focus();
}

// =============================================
// FUNÇÕES DE EDIÇÃO DE PRODUTOS
// =============================================

function abrirModalEditar(id) {
    const produto = produtosEstoque.find(p => p.id === id);
    if (!produto) return;
    
    const modalBody = document.getElementById('editarModalBody');
    if (!modalBody) return;
    
    modalBody.innerHTML = `
        <form id="formEditarProduto" class="form-editar">
            <div class="form-grid">
                <div class="form-group">
                    <label for="editarCodigo"><i class="fas fa-barcode"></i> Código</label>
                    <input type="text" id="editarCodigo" value="${produto.codigo}" required>
                </div>
                <div class="form-group">
                    <label for="editarNome"><i class="fas fa-tag"></i> Nome</label>
                    <input type="text" id="editarNome" value="${produto.nome}" required>
                </div>
                <div class="form-group">
                    <label for="editarCategoria"><i class="fas fa-folder"></i> Categoria</label>
                    <select id="editarCategoria" required>
                        <option value="papelaria" ${produto.categoria === 'papelaria' ? 'selected' : ''}>Papelaria</option>
                        <option value="informatica" ${produto.categoria === 'informatica' ? 'selected' : ''}>Informática</option>
                        <option value="eletronicos" ${produto.categoria === 'eletronicos' ? 'selected' : ''}>Eletrônicos</option>
                        <option value="escritorio" ${produto.categoria === 'escritorio' ? 'selected' : ''}>Escritório</option>
                        <option value="acessorios" ${produto.categoria === 'acessorios' ? 'selected' : ''}>Acessórios</option>
                        <option value="outros" ${produto.categoria === 'outros' ? 'selected' : ''}>Outros</option>
                    </select>
                </div>
                <div class="form-group">
                    <label for="editarMarca"><i class="fas fa-industry"></i> Marca</label>
                    <input type="text" id="editarMarca" value="${produto.marca || ''}">
                </div>
                <div class="form-group">
                    <label for="editarPrecoCompra"><i class="fas fa-shopping-cart"></i> Preço Compra (R$)</label>
                    <input type="number" id="editarPrecoCompra" value="${produto.precoCompra}" step="0.01" min="0">
                </div>
                <div class="form-group">
                    <label for="editarPrecoVenda"><i class="fas fa-tags"></i> Preço Venda (R$)</label>
                    <input type="number" id="editarPrecoVenda" value="${produto.precoVenda}" step="0.01" min="0" required>
                </div>
                <div class="form-group">
                    <label for="editarQuantidade"><i class="fas fa-boxes"></i> Quantidade</label>
                    <input type="number" id="editarQuantidade" value="${produto.quantidade}" min="0" required>
                </div>
                <div class="form-group">
                    <label for="editarEstoqueMinimo"><i class="fas fa-exclamation-triangle"></i> Estoque Mínimo</label>
                    <input type="number" id="editarEstoqueMinimo" value="${produto.estoqueMinimo}" min="0">
                </div>
            </div>
            <div class="form-group">
                <label for="editarDescricao"><i class="fas fa-file-alt"></i> Descrição</label>
                <textarea id="editarDescricao" rows="3" placeholder="Descreva o produto...">${produto.descricao || ''}</textarea>
            </div>
            <div class="form-buttons">
                <button type="button" class="btn-cancelar-edicao" id="btnCancelarEdicao">
                    <i class="fas fa-times"></i> Cancelar
                </button>
                <button type="submit" class="btn-salvar-edicao">
                    <i class="fas fa-save"></i> Salvar Alterações
                </button>
            </div>
        </form>
    `;
    
    const editarModal = document.getElementById('editarModal');
    if (editarModal) editarModal.style.display = 'flex';
    
    // Configurar evento do formulário
    const formEditar = document.getElementById('formEditarProduto');
    if (formEditar) {
        formEditar.addEventListener('submit', function(e) {
            e.preventDefault();
            salvarEdicaoProduto(id);
        });
    }
    
    // Configurar botão cancelar
    const btnCancelarEdicao = document.getElementById('btnCancelarEdicao');
    if (btnCancelarEdicao) {
        btnCancelarEdicao.addEventListener('click', function() {
            const editarModal = document.getElementById('editarModal');
            if (editarModal) editarModal.style.display = 'none';
        });
    }
}

function salvarEdicaoProduto(id) {
    const produto = produtosEstoque.find(p => p.id === id);
    if (!produto) return;
    
    // Capturar valores antigos para histórico
    const quantidadeAntiga = produto.quantidade;
    const precoVendaAntigo = produto.precoVenda;
    
    // Atualizar produto
    produto.codigo = document.getElementById('editarCodigo').value;
    produto.nome = document.getElementById('editarNome').value;
    produto.categoria = document.getElementById('editarCategoria').value;
    produto.marca = document.getElementById('editarMarca').value;
    produto.precoCompra = parseFloat(document.getElementById('editarPrecoCompra').value) || 0;
    produto.precoVenda = parseFloat(document.getElementById('editarPrecoVenda').value) || 0;
    produto.quantidade = parseInt(document.getElementById('editarQuantidade').value) || 0;
    produto.estoqueMinimo = parseInt(document.getElementById('editarEstoqueMinimo').value) || 5;
    produto.descricao = document.getElementById('editarDescricao').value;
    
    // Registrar movimentação se a quantidade mudou
    if (quantidadeAntiga !== produto.quantidade) {
        const tipo = produto.quantidade > quantidadeAntiga ? 'entrada' : 'saida';
        const diferenca = Math.abs(produto.quantidade - quantidadeAntiga);
        
        produto.movimentacoes = produto.movimentacoes || [];
        produto.movimentacoes.push({
            data: new Date().toISOString(),
            tipo: tipo,
            tipoMov: tipo,
            quantidade: diferenca,
            quantidadeAnterior: quantidadeAntiga,
            quantidadeAtual: produto.quantidade,
            motivo: 'Ajuste manual de estoque',
            usuario: 'Administrador',
            precoUnitario: produto.precoVenda,
            total: produto.precoVenda * diferenca
        });
    }
    
    // Registrar se o preço de venda mudou
    if (precoVendaAntigo !== produto.precoVenda) {
        produto.movimentacoes = produto.movimentacoes || [];
        produto.movimentacoes.push({
            data: new Date().toISOString(),
            tipo: 'ajuste',
            tipoMov: 'ajuste',
            motivo: `Preço alterado: ${formatCurrency(precoVendaAntigo)} → ${formatCurrency(produto.precoVenda)}`,
            usuario: 'Administrador',
            precoAnterior: precoVendaAntigo,
            precoAtual: produto.precoVenda
        });
    }
    
    if (salvarProdutos()) {
        // Atualizar lista de produtos
        carregarProdutos();
        
        // Fechar modal
        const editarModal = document.getElementById('editarModal');
        if (editarModal) editarModal.style.display = 'none';
        
        // CORREÇÃO 3: Mostrar confirmação de alteração
        showNotification('✅ Produto atualizado com sucesso!', 'success');
        
        // CORREÇÃO 3: Animar o card do produto editado
        setTimeout(() => {
            const produtoCard = document.querySelector(`.produto-card[data-id="${id}"]`);
            if (produtoCard) {
                produtoCard.classList.add('pulse-animation');
                produtoCard.style.boxShadow = '0 0 20px rgba(66, 153, 225, 0.4)';
                
                setTimeout(() => {
                    produtoCard.classList.remove('pulse-animation');
                    produtoCard.style.boxShadow = '';
                }, 2000);
            }
        }, 500);
        
    } else {
        showNotification('Erro ao salvar alterações!', 'error');
    }
}

function visualizarProduto(id) {
    const produto = produtosEstoque.find(p => p.id === id);
    if (!produto) return;
    
    const modalBody = document.getElementById('visualizarModalBody');
    if (!modalBody) return;
    
    // Preparar histórico de movimentações
    let historicoHTML = '';
    if (produto.movimentacoes && produto.movimentacoes.length > 0) {
        historicoHTML = `
            <div class="historico-container">
                <h4><i class="fas fa-history"></i> Histórico de Movimentações</h4>
                <div class="movimentacoes-list">
        `;
        
        // Ordenar movimentações por data (mais recente primeiro)
        const movimentacoesOrdenadas = [...produto.movimentacoes].sort((a, b) => 
            new Date(b.data) - new Date(a.data)
        ).slice(0, 10);
        
        movimentacoesOrdenadas.forEach(mov => {
            const dataFormatada = new Date(mov.data).toLocaleDateString('pt-BR');
            const horaFormatada = new Date(mov.data).toLocaleTimeString('pt-BR', { 
                hour: '2-digit', 
                minute: '2-digit' 
            });
            
            const tipoClasse = mov.tipo === 'entrada' || mov.tipoMov === 'entrada' ? 'entrada' : 
                             mov.tipo === 'saida' || mov.tipoMov === 'saida' ? 'saida' : 'outro';
            
            historicoHTML += `
                <div class="movimentacao-item ${tipoClasse}">
                    <div class="movimentacao-info">
                        <div class="movimentacao-data">
                            <i class="far fa-calendar"></i> ${dataFormatada} ${horaFormatada}
                        </div>
                        <div class="movimentacao-motivo">${mov.motivo || 'Movimentação'}</div>
                        ${mov.usuario ? `<div class="movimentacao-usuario"><i class="fas fa-user"></i> ${mov.usuario}</div>` : ''}
                    </div>
                    <div class="movimentacao-detalhes">
                        <span class="movimentacao-tipo ${tipoClasse}">
                            ${tipoClasse === 'entrada' ? 'ENTRADA' : 'SAÍDA'}
                        </span>
                        <div class="movimentacao-quantidade" style="color: ${tipoClasse === 'entrada' ? '#48bb78' : '#f56565'}">
                            ${mov.quantidade || 0} unidades
                        </div>
                        ${mov.total ? `<div class="movimentacao-valor">${formatCurrency(mov.total)}</div>` : ''}
                    </div>
                </div>
            `;
        });
        
        historicoHTML += `
                </div>
            </div>
        `;
    }
    
    // Calcular margem de lucro
    const margemLucro = produto.precoCompra > 0 
        ? ((produto.precoVenda - produto.precoCompra) / produto.precoCompra * 100).toFixed(1)
        : 0;
    
    // Calcular valor total em estoque
    const valorTotalEstoque = produto.quantidade * produto.precoVenda;
    
    modalBody.innerHTML = `
        <div class="produto-detalhes-container">
            <div class="produto-imagem-modal">
                ${produto.foto ? 
                    `<img src="${produto.foto}" alt="${produto.nome}">` : 
                    `<i class="fas fa-box" style="font-size: 64px; color: #cbd5e0;"></i>`
                }
            </div>
            
            <div class="produto-info-detalhada">
                <div class="produto-header-detalhado">
                    <div>
                        <span class="produto-codigo-detalhado">${produto.codigo}</span>
                        <h3>${produto.nome}</h3>
                        <div class="produto-categoria-detalhado">
                            <i class="fas fa-folder"></i> ${getCategoriaNome(produto.categoria)}
                            ${produto.marca ? `<span class="produto-marca-detalhado"><i class="fas fa-industry"></i> ${produto.marca}</span>` : ''}
                        </div>
                    </div>
                    <div class="produto-preco-detalhado">
                        <div class="preco-label">Preço de Venda</div>
                        <div class="preco-valor">${formatCurrency(produto.precoVenda)}</div>
                    </div>
                </div>
                
                <div class="produto-estatisticas">
                    <div class="estatistica-item">
                        <div class="estatistica-label">Preço de Compra</div>
                        <div class="estatistica-valor">${formatCurrency(produto.precoCompra)}</div>
                    </div>
                    <div class="estatistica-item">
                        <div class="estatistica-label">Margem de Lucro</div>
                        <div class="estatistica-valor" style="color: ${margemLucro > 0 ? '#48bb78' : '#f56565'}">
                            ${margemLucro}%
                        </div>
                    </div>
                    <div class="estatistica-item">
                        <div class="estatistica-label">Quantidade Atual</div>
                        <div class="estatistica-valor" style="color: ${getStatusCor(produto.quantidade, produto.estoqueMinimo)}">
                            ${produto.quantidade} unidades
                        </div>
                    </div>
                    <div class="estatistica-item">
                        <div class="estatistica-label">Estoque Mínimo</div>
                        <div class="estatistica-valor">${produto.estoqueMinimo} unidades</div>
                    </div>
                    <div class="estatistica-item">
                        <div class="estatistica-label">Valor Total em Estoque</div>
                        <div class="estatistica-valor" style="color: #ff7b00">${formatCurrency(valorTotalEstoque)}</div>
                    </div>
                    <div class="estatistica-item">
                        <div class="estatistica-label">Status do Estoque</div>
                        <div class="estatistica-valor" style="color: ${getStatusCor(produto.quantidade, produto.estoqueMinimo)}">
                            ${getStatusTexto(produto.quantidade, produto.estoqueMinimo)}
                        </div>
                    </div>
                </div>
                
                ${produto.descricao ? `
                    <div class="produto-descricao-detalhada">
                        <h4><i class="fas fa-align-left"></i> Descrição</h4>
                        <p>${produto.descricao}</p>
                    </div>
                ` : ''}
                
                ${historicoHTML}
                
                <div class="produto-rodape">
                    <div class="produto-data-cadastro">
                        <i class="fas fa-calendar"></i> Cadastrado em: ${new Date(produto.dataCadastro).toLocaleDateString('pt-BR')}
                    </div>
                    <div class="produto-id">
                        <i class="fas fa-hashtag"></i> ID: ${produto.id}
                    </div>
                </div>
            </div>
        </div>
    `;
    
    const visualizarModal = document.getElementById('visualizarModal');
    if (visualizarModal) visualizarModal.style.display = 'flex';
}

function excluirProduto(id) {
    const produto = produtosEstoque.find(p => p.id === id);
    if (!produto) return;
    
    if (!confirm(`Tem certeza que deseja excluir o produto "${produto.nome}"? Esta ação não pode ser desfeita.`)) {
        return;
    }
    
    const produtoIndex = produtosEstoque.findIndex(p => p.id === id);
    if (produtoIndex === -1) return;
    
    const produtoNome = produtosEstoque[produtoIndex].nome;
    produtosEstoque.splice(produtoIndex, 1);
    
    if (salvarProdutos()) {
        carregarProdutos();
        showNotification(`Produto "${produtoNome}" excluído com sucesso!`, 'warning');
    } else {
        showNotification('Erro ao excluir produto!', 'error');
    }
}

// =============================================
// FUNÇÕES DE RELATÓRIO
// =============================================

function atualizarGraficoCategorias() {
    const ctx = document.getElementById('categoriaChart');
    if (!ctx) return;
    
    try {
        // CORREÇÃO 5: Pegar dados das vendas do histórico
        const historicoVendas = JSON.parse(localStorage.getItem('pdv_historico_vendas')) || [];
        
        // Contar produtos vendidos por categoria
        const vendasPorCategoria = {};
        let totalVendas = 0;
        
        // Processar todas as vendas
        historicoVendas.forEach(venda => {
            if (venda.itens && Array.isArray(venda.itens)) {
                venda.itens.forEach(item => {
                    totalVendas++;
                    
                    // Buscar categoria do produto no estoque
                    const produtoEstoque = produtosEstoque.find(p => p.id === item.id);
                    let categoria = item.categoria;
                    
                    if (!categoria && produtoEstoque) {
                        categoria = getCategoriaNome(produtoEstoque.categoria);
                    }
                    
                    categoria = categoria || 'Outros';
                    
                    if (!vendasPorCategoria[categoria]) {
                        vendasPorCategoria[categoria] = {
                            quantidade: 0,
                            valor: 0
                        };
                    }
                    
                    vendasPorCategoria[categoria].quantidade++;
                    vendasPorCategoria[categoria].valor += item.total || 0;
                });
            }
        });
        
        // Se não houver vendas, mostrar distribuição do estoque
        if (totalVendas === 0) {
            const estoquePorCategoria = {};
            produtosEstoque.forEach(p => {
                const categoria = getCategoriaNome(p.categoria);
                if (!estoquePorCategoria[categoria]) {
                    estoquePorCategoria[categoria] = 0;
                }
                estoquePorCategoria[categoria] += p.quantidade;
            });
            
            const categorias = Object.keys(estoquePorCategoria);
            const quantidades = categorias.map(cat => estoquePorCategoria[cat]);
            
            gerarGraficoPizza(categorias, quantidades, [], 'Estoque por Categoria (Unidades)');
        } else {
            const categorias = Object.keys(vendasPorCategoria);
            const quantidades = categorias.map(cat => vendasPorCategoria[cat].quantidade);
            const valores = categorias.map(cat => vendasPorCategoria[cat].valor);
            
            gerarGraficoPizza(categorias, quantidades, valores, 'Vendas por Categoria');
        }
        
    } catch (error) {
        console.error('Erro ao gerar gráfico:', error);
        showNotification('Erro ao gerar gráfico de categorias!', 'error');
    }
}

function gerarGraficoPizza(labels, data, valores, titulo = 'Distribuição por Categoria') {
    const ctx = document.getElementById('categoriaChart').getContext('2d');
    
    // Destruir gráfico anterior se existir
    if (categoriaChart) {
        categoriaChart.destroy();
    }
    
    // Cores para as categorias
    const cores = [
        '#ff7b00', '#4299e1', '#48bb78', '#ed8936', 
        '#9f7aea', '#f56565', '#0bc5ea', '#a0aec0',
        '#68d391', '#f687b3', '#4fd1c7', '#d69e2e'
    ];
    
    categoriaChart = new Chart(ctx, {
        type: 'doughnut',
        data: {
            labels: labels,
            datasets: [{
                data: data,
                backgroundColor: cores.slice(0, labels.length),
                borderWidth: 1,
                hoverOffset: 15
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                title: {
                    display: true,
                    text: titulo,
                    font: {
                        size: 16,
                        weight: 'bold'
                    },
                    color: '#2d3748'
                },
                legend: {
                    position: 'right',
                    labels: {
                        padding: 20,
                        usePointStyle: true,
                        font: {
                            size: 12
                        }
                    }
                },
                tooltip: {
                    callbacks: {
                        label: function(context) {
                            const label = context.label || '';
                            const value = context.raw || 0;
                            const total = context.dataset.data.reduce((a, b) => a + b, 0);
                            const percentage = Math.round((value / total) * 100);
                            
                            // Se tiver valores, mostrar também
                            if (valores && valores[context.dataIndex]) {
                                return `${label}: ${value} (${percentage}%) - ${formatCurrency(valores[context.dataIndex])}`;
                            }
                            
                            return `${label}: ${value} (${percentage}%)`;
                        }
                    }
                }
            }
        }
    });
}

function gerarAlertasEstoque() {
    const alertasContainer = document.getElementById('alertasContainer');
    if (!alertasContainer) return;
    
    // Filtrar produtos com estoque baixo
    const alertas = produtosEstoque.filter(p => {
        const status = getStatusEstoque(p.quantidade, p.estoqueMinimo);
        return status === 'baixo' || status === 'critico' || status === 'esgotado';
    }).sort((a, b) => {
        // Ordenar por status: esgotado > crítico > baixo
        const statusA = getStatusEstoque(a.quantidade, a.estoqueMinimo);
        const statusB = getStatusEstoque(b.quantidade, b.estoqueMinimo);
        
        const ordem = { 'esgotado': 0, 'critico': 1, 'baixo': 2, 'normal': 3 };
        return ordem[statusA] - ordem[statusB];
    });
    
    alertasContainer.innerHTML = '';
    
    if (alertas.length === 0) {
        alertasContainer.innerHTML = `
            <div class="no-alerts">
                <i class="fas fa-check-circle"></i>
                <h4>Estoque em dia!</h4>
                <p>Todos os produtos estão com estoque suficiente.</p>
            </div>
        `;
        return;
    }
    
    // Contadores por tipo
    let esgotados = 0;
    let criticos = 0;
    let baixos = 0;
    
    alertas.forEach(alerta => {
        const status = getStatusEstoque(alerta.quantidade, alerta.estoqueMinimo);
        const statusCor = getStatusCor(alerta.quantidade, alerta.estoqueMinimo);
        
        if (status === 'esgotado') esgotados++;
        else if (status === 'critico') criticos++;
        else if (status === 'baixo') baixos++;
        
        const percentual = Math.round((alerta.quantidade / alerta.estoqueMinimo) * 100);
        const percentualDisplay = Math.min(percentual, 100);
        
        const alertaEl = document.createElement('div');
        alertaEl.className = `alerta-item ${status}`;
        
        alertaEl.innerHTML = `
            <div class="alerta-header">
                <div class="alerta-titulo">
                    <h4>${alerta.nome}</h4>
                    <span class="alerta-codigo">${alerta.codigo}</span>
                </div>
                <div class="alerta-status" style="color: ${statusCor}">
                    ${getStatusTexto(alerta.quantidade, alerta.estoqueMinimo)}
                </div>
            </div>
            
            <div class="alerta-info">
                <div class="alerta-estoque">
                    <div class="estoque-atual">
                        <span>Estoque Atual:</span>
                        <strong>${alerta.quantidade} uni.</strong>
                    </div>
                    <div class="estoque-minimo">
                        <span>Estoque Mínimo:</span>
                        <strong>${alerta.estoqueMinimo} uni.</strong>
                    </div>
                </div>
                
                <div class="alerta-progresso">
                    <div class="progresso-bar">
                        <div class="progresso-fill" style="width: ${percentualDisplay}%; background: ${statusCor};"></div>
                    </div>
                    <div class="progresso-texto">
                        <span>${percentual}% do mínimo</span>
                        <span>Faltam: ${Math.max(0, alerta.estoqueMinimo - alerta.quantidade)} uni.</span>
                    </div>
                </div>
            </div>
            
            <div class="alerta-acoes">
                <button class="btn-alerta-editar" data-id="${alerta.id}">
                    <i class="fas fa-edit"></i> Reabastecer
                </button>
            </div>
        `;
        
        alertasContainer.appendChild(alertaEl);
    });
    
    // Adicionar eventos aos botões de reabastecer
    document.querySelectorAll('.btn-alerta-editar').forEach(btn => {
        btn.addEventListener('click', function() {
            const id = parseInt(this.dataset.id);
            abrirModalEditar(id);
        });
    });
    
    // Adicionar resumo
    const resumoEl = document.createElement('div');
    resumoEl.className = 'alerta-resumo';
    resumoEl.innerHTML = `
        <div class="resumo-header">
            <i class="fas fa-exclamation-triangle"></i>
            <h4>Resumo de Alertas</h4>
        </div>
        <div class="resumo-contadores">
            <div class="contador-item esgotado">
                <span class="contador-numero">${esgotados}</span>
                <span class="contador-label">Esgotados</span>
            </div>
            <div class="contador-item critico">
                <span class="contador-numero">${criticos}</span>
                <span class="contador-label">Críticos</span>
            </div>
            <div class="contador-item baixo">
                <span class="contador-numero">${baixos}</span>
                <span class="contador-label">Baixos</span>
            </div>
            <div class="contador-item total">
                <span class="contador-numero">${alertas.length}</span>
                <span class="contador-label">Total</span>
            </div>
        </div>
    `;
    
    alertasContainer.prepend(resumoEl);
}

function atualizarMovimentacoes() {
    const movimentacoesContainer = document.getElementById('movimentacoesContainer');
    if (!movimentacoesContainer) return;
    
    // Coletar todas as movimentações
    const todasMovimentacoes = [];
    
    // Movimentações de estoque
    produtosEstoque.forEach(produto => {
        if (produto.movimentacoes && Array.isArray(produto.movimentacoes)) {
            produto.movimentacoes.forEach(mov => {
                todasMovimentacoes.push({
                    ...mov,
                    produto: produto.nome,
                    codigo: produto.codigo,
                    categoria: getCategoriaNome(produto.categoria),
                    tipo: mov.tipo || mov.tipoMov || 'estoque'
                });
            });
        }
    });
    
    // Vendas do histórico
    try {
        const historicoVendas = JSON.parse(localStorage.getItem('pdv_historico_vendas')) || [];
        historicoVendas.forEach(venda => {
            if (venda.itens && Array.isArray(venda.itens)) {
                venda.itens.forEach(item => {
                    todasMovimentacoes.push({
                        data: venda.data,
                        tipo: 'venda',
                        produto: item.nome,
                        codigo: item.codigo || `VEND-${venda.numero}`,
                        categoria: item.categoria || 'Venda',
                        quantidade: item.quantidade,
                        total: item.total,
                        motivo: `Venda #${venda.numero}`,
                        usuario: venda.operador
                    });
                });
            }
        });
    } catch (error) {
        console.error('Erro ao carregar vendas para movimentações:', error);
    }
    
    // Ordenar por data (mais recente primeiro)
    todasMovimentacoes.sort((a, b) => new Date(b.data) - new Date(a.data));
    
    // Pegar as últimas 20
    const ultimasMovimentacoes = todasMovimentacoes.slice(0, 20);
    
    movimentacoesContainer.innerHTML = '';
    
    if (ultimasMovimentacoes.length === 0) {
        movimentacoesContainer.innerHTML = `
            <div class="no-movements">
                <i class="fas fa-history"></i>
                <h4>Nenhuma movimentação</h4>
                <p>Não há movimentações registradas no período.</p>
            </div>
        `;
        return;
    }
    
    ultimasMovimentacoes.forEach(mov => {
        try {
            const dataObj = new Date(mov.data);
            const dataFormatada = dataObj.toLocaleDateString('pt-BR');
            const horaFormatada = dataObj.toLocaleTimeString('pt-BR', { 
                hour: '2-digit', 
                minute: '2-digit' 
            });
            
            const tipoClasse = mov.tipo === 'entrada' ? 'entrada' : 
                             mov.tipo === 'saida' ? 'saida' :
                             mov.tipo === 'venda' ? 'venda' : 'outro';
            
            const tipoTexto = mov.tipo === 'entrada' ? 'ENTRADA' :
                            mov.tipo === 'saida' ? 'SAÍDA' :
                            mov.tipo === 'venda' ? 'VENDA' : 'ESTOQUE';
            
            const movEl = document.createElement('div');
            movEl.className = `movimentacao-item ${tipoClasse}`;
            
            movEl.innerHTML = `
                <div class="movimentacao-content">
                    <div class="movimentacao-header">
                        <h4>${mov.produto}</h4>
                        <span class="movimentacao-tipo ${tipoClasse}">${tipoTexto}</span>
                    </div>
                    
                    <div class="movimentacao-info">
                        <div class="movimentacao-detalhes">
                            <span class="movimentacao-codigo">${mov.codigo}</span>
                            <span class="movimentacao-categoria">${mov.categoria}</span>
                        </div>
                        
                        <div class="movimentacao-data">
                            <i class="far fa-calendar"></i> ${dataFormatada} ${horaFormatada}
                            ${mov.usuario ? `<span class="movimentacao-usuario"><i class="fas fa-user"></i> ${mov.usuario}</span>` : ''}
                        </div>
                        
                        ${mov.motivo ? `<div class="movimentacao-motivo">${mov.motivo}</div>` : ''}
                    </div>
                </div>
                
                <div class="movimentacao-valores">
                    <div class="movimentacao-quantidade">
                        ${mov.quantidade ? `<strong>${mov.quantidade}</strong> unidades` : ''}
                    </div>
                    ${mov.total ? `<div class="movimentacao-total">${formatCurrency(mov.total)}</div>` : ''}
                </div>
            `;
            
            movimentacoesContainer.appendChild(movEl);
        } catch (e) {
            console.error('Erro ao processar movimentação:', e, mov);
        }
    });
}

function gerarRelatorio() {
    try {
        // CORREÇÃO 5: Atualizar gráfico de categorias
        atualizarGraficoCategorias();
        
        // Gerar alertas de estoque
        gerarAlertasEstoque();
        
        // Atualizar movimentações
        atualizarMovimentacoes();
        
        showNotification('Relatório gerado com sucesso!', 'success');
        
    } catch (error) {
        console.error('Erro ao gerar relatório:', error);
        showNotification('Erro ao gerar relatório!', 'error');
    }
}

function exportarRelatorio() {
    try {
        const dadosExportacao = {
            produtos: produtosEstoque,
            totalProdutos: produtosEstoque.length,
            valorTotalEstoque: produtosEstoque.reduce((total, p) => total + (p.precoVenda * p.quantidade), 0),
            dataExportacao: new Date().toISOString(),
            alertas: produtosEstoque.filter(p => {
                const status = getStatusEstoque(p.quantidade, p.estoqueMinimo);
                return status !== 'normal';
            }).map(p => ({
                nome: p.nome,
                codigo: p.codigo,
                categoria: getCategoriaNome(p.categoria),
                quantidade: p.quantidade,
                estoqueMinimo: p.estoqueMinimo,
                status: getStatusEstoque(p.quantidade, p.estoqueMinimo)
            }))
        };
        
        if (exportarDadosParaJSON(`relatorio_estoque_${new Date().toISOString().slice(0,10)}.json`, dadosExportacao)) {
            showNotification('Relatório exportado com sucesso!', 'success');
        }
        
    } catch (error) {
        console.error('Erro ao exportar relatório:', error);
        showNotification('Erro ao exportar relatório!', 'error');
    }
}

// =============================================
// INICIALIZAÇÃO
// =============================================

document.addEventListener('DOMContentLoaded', function() {
    console.log('Inicializando sistema de estoque...');
    
    // CORREÇÃO 2: Garantir que os dados são carregados e salvos
    if (!localStorage.getItem('pdv_estoque_produtos')) {
        localStorage.setItem('pdv_estoque_produtos', JSON.stringify(produtosEstoque));
    } else {
        produtosEstoque = JSON.parse(localStorage.getItem('pdv_estoque_produtos'));
        currentProductId = produtosEstoque.length > 0 ? Math.max(...produtosEstoque.map(p => p.id)) + 1 : 1;
    }
    
    // Carregar produtos ao iniciar
    carregarProdutos();
    
    // Event Listeners para abas
    const tabBtns = document.querySelectorAll('.tab-btn');
    tabBtns.forEach(btn => {
        btn.addEventListener('click', function() {
            const tabId = this.dataset.tab;
            
            // Remover classe active de todas as abas
            tabBtns.forEach(b => b.classList.remove('active'));
            document.querySelectorAll('.tab-pane').forEach(p => p.classList.remove('active'));
            
            // Adicionar classe active à aba clicada
            this.classList.add('active');
            const tabPane = document.getElementById(`${tabId}-tab`);
            if (tabPane) tabPane.classList.add('active');
            
            // Se for a aba de relatório, gerar relatório
            if (tabId === 'relatorio') {
                setTimeout(() => {
                    gerarRelatorio();
                }, 100);
            }
        });
    });
    
    // Foto do produto
    const btnEscolherFoto = document.getElementById('btnEscolherFoto');
    const fotoProdutoInput = document.getElementById('fotoProduto');
    if (btnEscolherFoto && fotoProdutoInput) {
        btnEscolherFoto.addEventListener('click', () => fotoProdutoInput.click());
    }
    
    if (fotoProdutoInput) {
        fotoProdutoInput.addEventListener('change', function() {
            if (this.files && this.files[0]) {
                const reader = new FileReader();
                const fotoPreview = document.getElementById('fotoPreview');
                
                reader.onload = function(e) {
                    if (fotoPreview) {
                        fotoPreview.innerHTML = `<img src="${e.target.result}" alt="Preview">`;
                    }
                };
                
                reader.readAsDataURL(this.files[0]);
            }
        });
    }
    
    // Gerar código
    const gerarCodigoBtn = document.getElementById('gerarCodigo');
    if (gerarCodigoBtn) {
        gerarCodigoBtn.addEventListener('click', function() {
            const produtoCategoria = document.getElementById('produtoCategoria');
            const produtoCodigo = document.getElementById('produtoCodigo');
            
            if (!produtoCategoria.value) {
                showNotification('Selecione uma categoria primeiro!', 'warning');
                produtoCategoria.focus();
                return;
            }
            
            if (produtoCodigo) {
                produtoCodigo.value = gerarCodigoProduto(produtoCategoria.value);
            }
        });
    }
    
    // Limpar formulário
    const btnLimpar = document.getElementById('btnLimpar');
    if (btnLimpar) {
        btnLimpar.addEventListener('click', limparFormulario);
    }
    
    // Cadastrar produto
    const btnCadastrar = document.getElementById('btnCadastrar');
    if (btnCadastrar) {
        btnCadastrar.addEventListener('click', cadastrarProduto);
    }
    
    // Filtros da lista
    const buscaProdutoInput = document.getElementById('buscaProduto');
    const filtroCategoriaSelect = document.getElementById('filtroCategoria');
    const filtroStatusSelect = document.getElementById('filtroStatus');
    
    if (buscaProdutoInput) {
        buscaProdutoInput.addEventListener('input', function() {
            carregarProdutos(this.value, 
                filtroCategoriaSelect ? filtroCategoriaSelect.value : '',
                filtroStatusSelect ? filtroStatusSelect.value : ''
            );
        });
    }
    
    if (filtroCategoriaSelect) {
        filtroCategoriaSelect.addEventListener('change', function() {
            carregarProdutos(
                buscaProdutoInput ? buscaProdutoInput.value : '',
                this.value,
                filtroStatusSelect ? filtroStatusSelect.value : ''
            );
        });
    }
    
    if (filtroStatusSelect) {
        filtroStatusSelect.addEventListener('change', function() {
            carregarProdutos(
                buscaProdutoInput ? buscaProdutoInput.value : '',
                filtroCategoriaSelect ? filtroCategoriaSelect.value : '',
                this.value
            );
        });
    }
    
    // Relatório
    const btnGerarRelatorio = document.getElementById('btnGerarRelatorio');
    if (btnGerarRelatorio) {
        btnGerarRelatorio.addEventListener('click', gerarRelatorio);
    }
    
    const btnExportar = document.getElementById('btnExportar');
    if (btnExportar) {
        btnExportar.addEventListener('click', exportarRelatorio);
    }
    
    // Auto-geração de código quando muda categoria
    const produtoCategoria = document.getElementById('produtoCategoria');
    if (produtoCategoria) {
        produtoCategoria.addEventListener('change', function() {
            const produtoCodigo = document.getElementById('produtoCodigo');
            if (this.value && produtoCodigo && !produtoCodigo.value) {
                produtoCodigo.value = gerarCodigoProduto(this.value);
            }
        });
    }
    
    // Sugerir preço de venda baseado no preço de compra
    const produtoPrecoCompra = document.getElementById('produtoPrecoCompra');
    const produtoPrecoVenda = document.getElementById('produtoPrecoVenda');
    
    if (produtoPrecoCompra && produtoPrecoVenda) {
        produtoPrecoCompra.addEventListener('blur', function() {
            const precoCompra = parseFloat(this.value) || 0;
            if (precoCompra > 0 && (!produtoPrecoVenda.value || produtoPrecoVenda.value === '0')) {
                // Sugerir 100% de margem
                produtoPrecoVenda.value = (precoCompra * 2).toFixed(2);
            }
        });
    }
    
    // CORREÇÃO 5: Inicializar gráfico na primeira carga
    if (document.getElementById('relatorio-tab') && document.getElementById('relatorio-tab').classList.contains('active')) {
        setTimeout(() => {
            atualizarGraficoCategorias();
            gerarAlertasEstoque();
            atualizarMovimentacoes();
        }, 300);
    }
    
    console.log('✅ Sistema de estoque inicializado com', produtosEstoque.length, 'produtos');
    showNotification(`Sistema de estoque carregado com ${produtosEstoque.length} produtos`, 'info');
});

// =============================================
// FUNÇÃO PARA ATUALIZAR PRODUTOS NAS VENDAS
// =============================================

window.atualizarProdutosVendas = function() {
    console.log('🔄 Produtos atualizados para vendas');
    // Esta função será chamada quando produtos forem atualizados no estoque
    salvarProdutos();
};