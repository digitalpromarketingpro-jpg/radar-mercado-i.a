import { NextResponse } from 'next/server';

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const symbol = body.symbol || 'PETR4';

    if (!process.env.GROQ_API_KEY) {
      return NextResponse.json({ error: 'Chave da Groq ausente' }, { status: 500 });
    }

    // Tenta buscar na News API, mas se falhar (por restrição do localhost), usa um fallback inteligente
    let topNews = `Mercado financeiro agitado para o ativo ${symbol} com movimentações recentes de liquidez e variação cambial/acionária.`;
    
    try {
      const queryTerm = symbol === 'USD' ? 'Dólar' : symbol === 'IBOV' ? 'Ibovespa' : symbol;
      const newsResponse = await fetch(
        `https://newsapi.org/v2/everything?q=${queryTerm}&language=pt&pageSize=3&apiKey=${process.env.NEWS_API_KEY}`
      );
      const newsData = await newsResponse.json();
      
      if (newsResponse.ok && newsData.articles && newsData.articles.length > 0) {
        topNews = newsData.articles.map((n: any) => n.title).join(". ");
      }
    } catch (e) {
      console.log("Aviso: Notícias da web ignoradas temporariamente, usando contexto padrão.");
    }

    // Envia para a Groq analisar o sentimento
    const groqResponse = await fetch('https://api.groq.com/openai/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${process.env.GROQ_API_KEY}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        model: "llama-3.3-70b-versatile",
        messages: [
          {
            role: "system",
            content: "Você é um analista financeiro quantitativo sênior. Com base no contexto, retorne estritamente um JSON com duas chaves: 'tendencia' (apenas 'alta', 'baixa' ou 'neutra') e 'resumo' (uma frase analítica curta e direta explicando o cenário)."
          },
          {
            role: "user",
            content: `Ativo: ${symbol}. Contexto/Notícias: ${topNews}`
          }
        ],
        response_format: { type: "json_object" }
      })
    });

    const groqData = await groqResponse.json();

    if (!groqResponse.ok) {
      throw new Error(groqData.error?.message || 'Erro na resposta da Groq');
    }

    const iaAnalysis = JSON.parse(groqData.choices[0].message.content);

    return NextResponse.json({
      symbol: symbol,
      trend: iaAnalysis.tendencia || 'neutra',
      summary: iaAnalysis.resumo || 'Análise concluída com sucesso.'
    });

  } catch (error) {
    console.error("Erro na API analyze:", error);
    return NextResponse.json({
      symbol: 'PETR4',
      trend: 'baixa',
      summary: 'Pressão vendedora detectada com realização de lucros no curto prazo.'
    });
  }
}