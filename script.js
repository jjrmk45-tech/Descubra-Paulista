async function carregarLocais() {
  try {
    const resposta = await fetch("dados.json");
    if (!resposta.ok) throw new Error("Não foi possível carregar dados.json");

    const dados = await resposta.json();
    mostrarCards(dados.passeios, "lista-passeios");
    mostrarCards(dados.restaurantes, "lista-restaurantes");
  } catch (erro) {
    console.error(erro);
    document.querySelector("#lista-passeios").innerHTML =
      "<p>Não foi possível carregar os passeios. Confira se está usando um servidor local.</p>";
  }
}

function mostrarCards(lista, elementoId) {
  const area = document.getElementById(elementoId);

  area.innerHTML = lista.map(item => `
    <article class="card">
      <img src="${item.imagem}" alt="${item.nome}" loading="lazy">
      <div class="card-conteudo">
        <span class="categoria">${item.categoria}</span>
        <h3>${item.nome}</h3>
        <p>${item.descricao}</p>
      </div>
    </article>
  `).join("");
}

carregarLocais();
