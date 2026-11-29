const formCep = document.querySelector("#form-cep");
const campoCep = document.querySelector("#cep");
const botaoConsulta = formCep.querySelector("button");
const statusCep = document.querySelector("#status-cep");
const resultadoCep = document.querySelector("#resultado-cep");
const camposEndereco = resultadoCep.querySelectorAll("[data-campo]");
let consultaAtiva = null;

campoCep.addEventListener("input", () => {
  // Uma resposta anterior já não corresponde ao CEP que está sendo editado.
  consultaAtiva?.abort();
  consultaAtiva = null;
  botaoConsulta.disabled = false;
  campoCep.removeAttribute("aria-invalid");
  statusCep.textContent = "";
  resultadoCep.hidden = true;
});

function mostrarEndereco(endereco) {
  const estado = [endereco.estado, endereco.uf].filter(Boolean).join(" – ");
  const dados = { ...endereco, estado };
  for (const campo of camposEndereco) {
    campo.textContent = dados[campo.dataset.campo] || "Não informado";
  }
  resultadoCep.hidden = false;
}

formCep.addEventListener("submit", async (evento) => {
  evento.preventDefault();
  if (consultaAtiva) return;

  const cep = campoCep.value.trim();
  resultadoCep.hidden = true;
  if (!/^\d{5}-?\d{3}$/.test(cep)) {
    statusCep.textContent = "CEP inválido. Use oito dígitos, como 01001-000.";
    campoCep.setAttribute("aria-invalid", "true");
    campoCep.focus();
    return;
  }

  const controle = new AbortController();
  consultaAtiva = controle;
  botaoConsulta.disabled = true;
  statusCep.textContent = "Consultando o ViaCEP…";
  const tempoLimite = setTimeout(() => controle.abort(), 12000);

  try {
    const numero = cep.replace("-", "");
    const resposta = await fetch(`https://viacep.com.br/ws/${numero}/json/`, {
      signal: controle.signal,
    });
    if (!resposta.ok) throw new Error(`HTTP ${resposta.status}`);

    const endereco = await resposta.json();
    if (controle !== consultaAtiva) return;
    if (endereco.erro) {
      statusCep.textContent = "CEP não encontrado. Confira os números e tente novamente.";
      return;
    }
    if (!endereco.cep) throw new Error("Resposta sem CEP");

    mostrarEndereco(endereco);
    statusCep.textContent = `Consulta concluída para o CEP ${endereco.cep}.`;
  } catch {
    if (controle === consultaAtiva) {
      statusCep.textContent = "Falha na comunicação com o ViaCEP. Tente novamente.";
    }
  } finally {
    clearTimeout(tempoLimite);
    if (controle === consultaAtiva) {
      consultaAtiva = null;
      botaoConsulta.disabled = false;
    }
  }
});
