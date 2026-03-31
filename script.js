let xmlData = null;
let disciplinas = [];

// Elementos do DOM
const xmlFileInput = document.getElementById('xmlFileInput');
const uploadSection = document.getElementById('uploadSection');
const contentSection = document.getElementById('contentSection');
const resetBtn = document.getElementById('resetBtn');
const searchInput = document.getElementById('searchInput');
const statusFilter = document.getElementById('statusFilter');
const periodoFilter = document.getElementById('periodoFilter');

// Event Listeners
xmlFileInput.addEventListener('change', handleFileSelect);
resetBtn.addEventListener('click', resetView);
searchInput.addEventListener('input', filterDisciplinas);
statusFilter.addEventListener('change', filterDisciplinas);
periodoFilter.addEventListener('change', filterDisciplinas);

// Drag and Drop
const uploadLabel = document.querySelector('.upload-label');
uploadLabel.addEventListener('dragover', (e) => {
    e.preventDefault();
    uploadLabel.style.background = '#f0f4ff';
});

uploadLabel.addEventListener('dragleave', () => {
    uploadLabel.style.background = '';
});

uploadLabel.addEventListener('drop', (e) => {
    e.preventDefault();
    uploadLabel.style.background = '';
    const files = e.dataTransfer.files;
    if (files.length > 0 && files[0].name.endsWith('.xml')) {
        xmlFileInput.files = files;
        handleFileSelect({ target: { files: files } });
    }
});

function handleFileSelect(event) {
    const file = event.target.files[0];
    if (!file) return;

    if (!file.name.endsWith('.xml')) {
        alert('Por favor, selecione um arquivo XML válido.');
        return;
    }

    const reader = new FileReader();
    reader.onload = function(e) {
        try {
            const parser = new DOMParser();
            xmlData = parser.parseFromString(e.target.result, 'text/xml');
            
            // Verificar erros de parsing
            const parserError = xmlData.querySelector('parsererror');
            if (parserError) {
                throw new Error('Erro ao processar o XML: ' + parserError.textContent);
            }

            processXML(xmlData);
            uploadSection.style.display = 'none';
            contentSection.style.display = 'block';
        } catch (error) {
            alert('Erro ao processar o arquivo XML: ' + error.message);
            console.error(error);
        }
    };
    reader.readAsText(file);
}

function processXML(xml) {
    // Processar informações do aluno
    processAlunoInfo(xml);
    
    // Processar informações do curso
    processCursoInfo(xml);
    
    // Processar informações da IES
    processIESInfo(xml);
    
    // Processar disciplinas
    processDisciplinas(xml);
    
    // Atualizar filtros e estatísticas
    updateFilters();
    updateStats();
    displayDisciplinas(disciplinas);
}

function processAlunoInfo(xml) {
    const aluno = xml.querySelector('Aluno');
    if (!aluno) return;

    const alunoInfo = document.getElementById('alunoInfo');
    alunoInfo.innerHTML = '';

    const fields = [
        { tag: 'ID', label: 'ID' },
        { tag: 'Nome', label: 'Nome' },
        { tag: 'NomeSocial', label: 'Nome Social' },
        { tag: 'Sexo', label: 'Sexo' },
        { tag: 'Nacionalidade', label: 'Nacionalidade' },
        { tag: 'CPF', label: 'CPF' },
        { tag: 'DataNascimento', label: 'Data de Nascimento' }
    ];

    fields.forEach(field => {
        const element = aluno.querySelector(field.tag);
        if (element && element.textContent.trim()) {
            let value = element.textContent.trim();
            
            // Formatação especial para CPF
            if (field.tag === 'CPF' && value.length === 11) {
                value = value.replace(/(\d{3})(\d{3})(\d{3})(\d{2})/, '$1.$2.$3-$4');
            }
            
            // Formatação especial para Data
            if (field.tag === 'DataNascimento' && value) {
                value = formatDate(value);
            }

            alunoInfo.appendChild(createInfoItem(field.label, value));
        }
    });

    // Naturalidade
    const naturalidade = aluno.querySelector('Naturalidade');
    if (naturalidade) {
        const municipio = naturalidade.querySelector('NomeMunicipio')?.textContent || '';
        const uf = naturalidade.querySelector('UF')?.textContent || '';
        if (municipio || uf) {
            alunoInfo.appendChild(createInfoItem('Naturalidade', `${municipio} - ${uf}`));
        }
    }

    // RG
    const rg = aluno.querySelector('RG');
    if (rg) {
        const numero = rg.querySelector('Numero')?.textContent || '';
        const orgao = rg.querySelector('OrgaoExpedidor')?.textContent || '';
        const uf = rg.querySelector('UF')?.textContent || '';
        if (numero) {
            alunoInfo.appendChild(createInfoItem('RG', `${numero} - ${orgao} (${uf})`));
        }
    }
}

function processCursoInfo(xml) {
    const dadosCurso = xml.querySelector('DadosCurso');
    if (!dadosCurso) return;

    const cursoInfo = document.getElementById('cursoInfo');
    cursoInfo.innerHTML = '';

    const nomeCurso = dadosCurso.querySelector('NomeCurso')?.textContent || '';
    const codigoCurso = dadosCurso.querySelector('CodigoCursoEMEC')?.textContent || '';
    
    if (nomeCurso) cursoInfo.appendChild(createInfoItem('Nome do Curso', nomeCurso));
    if (codigoCurso) cursoInfo.appendChild(createInfoItem('Código do Curso (EMEC)', codigoCurso));

    // Habilitação
    const habilitacao = dadosCurso.querySelector('Habilitacao');
    if (habilitacao) {
        const nomeHabilitacao = habilitacao.querySelector('NomeHabilitacao')?.textContent || '';
        const dataHabilitacao = habilitacao.querySelector('DataHabilitacao')?.textContent || '';
        if (nomeHabilitacao) cursoInfo.appendChild(createInfoItem('Habilitação', nomeHabilitacao));
        if (dataHabilitacao) cursoInfo.appendChild(createInfoItem('Data de Habilitação', formatDate(dataHabilitacao)));
    }
}

function processIESInfo(xml) {
    const ies = xml.querySelector('IesEmissora');
    if (!ies) return;

    const iesInfo = document.getElementById('iesInfo');
    iesInfo.innerHTML = '';

    const nome = ies.querySelector('Nome')?.textContent || '';
    const codigoMEC = ies.querySelector('CodigoMEC')?.textContent || '';
    const cnpj = ies.querySelector('CNPJ')?.textContent || '';

    if (nome) iesInfo.appendChild(createInfoItem('Nome', nome));
    if (codigoMEC) iesInfo.appendChild(createInfoItem('Código MEC', codigoMEC));
    if (cnpj) {
        const cnpjFormatado = formatCNPJ(cnpj);
        iesInfo.appendChild(createInfoItem('CNPJ', cnpjFormatado));
    }

    // Endereço
    const endereco = ies.querySelector('Endereco');
    if (endereco) {
        const logradouro = endereco.querySelector('Logradouro')?.textContent || '';
        const numero = endereco.querySelector('Numero')?.textContent || '';
        const bairro = endereco.querySelector('Bairro')?.textContent || '';
        const municipio = endereco.querySelector('NomeMunicipio')?.textContent || '';
        const uf = endereco.querySelector('UF')?.textContent || '';
        const cep = endereco.querySelector('CEP')?.textContent || '';

        let enderecoCompleto = '';
        if (logradouro && numero) enderecoCompleto += `${logradouro}, ${numero}`;
        if (bairro) enderecoCompleto += ` - ${bairro}`;
        if (municipio && uf) enderecoCompleto += `, ${municipio} - ${uf}`;
        if (cep) {
            const cepFormatado = cep.replace(/(\d{5})(\d{3})/, '$1-$2');
            enderecoCompleto += ` - CEP: ${cepFormatado}`;
        }

        if (enderecoCompleto) {
            iesInfo.appendChild(createInfoItem('Endereço', enderecoCompleto));
        }
    }
}

function processDisciplinas(xml) {
    disciplinas = [];
    const disciplinasElements = xml.querySelectorAll('Disciplina');

    disciplinasElements.forEach(disciplina => {
        const codigo = disciplina.querySelector('CodigoDisciplina')?.textContent || '';
        const nome = disciplina.querySelector('NomeDisciplina')?.textContent || '';
        const periodo = disciplina.querySelector('PeriodoLetivo')?.textContent || '';
        const cargaHoraria = disciplina.querySelector('CargaHoraria HoraAula')?.textContent || '0';
        const nota = disciplina.querySelector('NotaAteCem')?.textContent || '0';
        const aprovado = disciplina.querySelector('Aprovado') !== null;
        const reprovado = disciplina.querySelector('Reprovado') !== null;

        const docentes = [];
        const docentesElements = disciplina.querySelectorAll('Docente');
        docentesElements.forEach(docente => {
            const nomeDocente = docente.querySelector('Nome')?.textContent || '';
            const titulacao = docente.querySelector('Titulacao')?.textContent || '';
            if (nomeDocente) {
                docentes.push({ nome: nomeDocente, titulacao });
            }
        });

        disciplinas.push({
            codigo,
            nome,
            periodo,
            cargaHoraria: parseInt(cargaHoraria) || 0,
            nota: parseFloat(nota) || 0,
            status: aprovado ? 'aprovado' : (reprovado ? 'reprovado' : 'indefinido'),
            docentes
        });
    });

    // Ordenar por período e depois por nome
    disciplinas.sort((a, b) => {
        if (a.periodo !== b.periodo) {
            return a.periodo.localeCompare(b.periodo);
        }
        return a.nome.localeCompare(b.nome);
    });
}

function displayDisciplinas(disciplinasToShow) {
    const grid = document.getElementById('disciplinasGrid');
    grid.innerHTML = '';

    if (disciplinasToShow.length === 0) {
        grid.innerHTML = '<p style="grid-column: 1 / -1; text-align: center; padding: 40px; color: #666;">Nenhuma disciplina encontrada com os filtros selecionados.</p>';
        return;
    }

    disciplinasToShow.forEach(disciplina => {
        const card = document.createElement('div');
        card.className = `disciplina-card ${disciplina.status}`;

        const statusBadge = disciplina.status === 'aprovado' 
            ? '<span class="status-badge aprovado">✓ Aprovado</span>'
            : disciplina.status === 'reprovado'
            ? '<span class="status-badge reprovado">✗ Reprovado</span>'
            : '';

        let docentesHTML = '';
        if (disciplina.docentes.length > 0) {
            docentesHTML = '<div class="docentes-list">';
            docentesHTML += '<label>Docente(s):</label>';
            disciplina.docentes.forEach(docente => {
                docentesHTML += `<div class="docente-item">${docente.nome}${docente.titulacao ? ` - ${docente.titulacao}` : ''}</div>`;
            });
            docentesHTML += '</div>';
        }

        card.innerHTML = `
            <div class="disciplina-header">
                <div class="disciplina-nome">${disciplina.nome}</div>
                <div class="disciplina-codigo">${disciplina.codigo}</div>
            </div>
            <div class="disciplina-details">
                <div class="detail-item">
                    <label>Período Letivo</label>
                    <span>${disciplina.periodo || 'N/A'}</span>
                </div>
                <div class="detail-item">
                    <label>Carga Horária</label>
                    <span>${disciplina.cargaHoraria}h</span>
                </div>
            </div>
            <div class="nota-display ${disciplina.status}">
                Nota: ${disciplina.nota.toFixed(2)}
            </div>
            ${statusBadge}
            ${docentesHTML}
        `;

        grid.appendChild(card);
    });
}

function filterDisciplinas() {
    const searchTerm = searchInput.value.toLowerCase();
    const statusValue = statusFilter.value;
    const periodoValue = periodoFilter.value;

    let filtered = disciplinas.filter(disciplina => {
        const matchesSearch = disciplina.nome.toLowerCase().includes(searchTerm) ||
                             disciplina.codigo.toLowerCase().includes(searchTerm);
        const matchesStatus = statusValue === 'all' || disciplina.status === statusValue;
        const matchesPeriodo = periodoValue === 'all' || disciplina.periodo === periodoValue;

        return matchesSearch && matchesStatus && matchesPeriodo;
    });

    displayDisciplinas(filtered);
    updateStats(filtered);
}

function updateFilters() {
    const periodos = [...new Set(disciplinas.map(d => d.periodo).filter(p => p))].sort();
    periodoFilter.innerHTML = '<option value="all">Todos os períodos</option>';
    periodos.forEach(periodo => {
        const option = document.createElement('option');
        option.value = periodo;
        option.textContent = periodo;
        periodoFilter.appendChild(option);
    });
}

function updateStats(filteredDisciplinas = null) {
    const disciplinasToCount = filteredDisciplinas || disciplinas;
    
    const total = disciplinasToCount.length;
    const aprovadas = disciplinasToCount.filter(d => d.status === 'aprovado').length;
    const reprovadas = disciplinasToCount.filter(d => d.status === 'reprovado').length;
    const cargaHorariaTotal = disciplinasToCount.reduce((sum, d) => sum + d.cargaHoraria, 0);

    document.getElementById('totalDisciplinas').textContent = `Total: ${total}`;
    document.getElementById('aprovadasCount').textContent = `Aprovadas: ${aprovadas}`;
    document.getElementById('reprovadasCount').textContent = `Reprovadas: ${reprovadas}`;
    document.getElementById('cargaHorariaTotal').textContent = `Carga Horária Total: ${cargaHorariaTotal}h`;
}

function createInfoItem(label, value) {
    const item = document.createElement('div');
    item.className = 'info-item';
    item.innerHTML = `
        <label>${label}</label>
        <span>${value}</span>
    `;
    return item;
}

function formatDate(dateString) {
    if (!dateString) return '';
    const date = new Date(dateString);
    if (isNaN(date.getTime())) return dateString;
    return date.toLocaleDateString('pt-BR');
}

function formatCNPJ(cnpj) {
    if (!cnpj || cnpj.length !== 14) return cnpj;
    return cnpj.replace(/(\d{2})(\d{3})(\d{3})(\d{4})(\d{2})/, '$1.$2.$3/$4-$5');
}

function resetView() {
    xmlData = null;
    disciplinas = [];
    xmlFileInput.value = '';
    uploadSection.style.display = 'block';
    contentSection.style.display = 'none';
    searchInput.value = '';
    statusFilter.value = 'all';
    periodoFilter.value = 'all';
}
