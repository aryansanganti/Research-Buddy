# Research Buddy

Research Buddy summarizes the methods in PDFs and images, draws a method graph, and suggests a replication outline. It uses Gemini to generate those suggestions. The code and estimates in an analysis need human review before use.

[Try the public sample](https://aryansanganti.github.io/Research-Buddy/) · It runs without signing in or supplying an API key.

## Try it locally

Use Node.js 22.18 or later.

```sh
git clone https://github.com/aryansanganti/Research-Buddy.git
cd Research-Buddy
npm ci
npm run dev
```

Open [the local preview](http://127.0.0.1:3000) and choose **Try a sample analysis**. The sample runs from saved output without an API key.

To analyze your own files, copy `.env.example` to `.env.local`, set `GEMINI_API_KEY`, and start the API in a second terminal with `npm start`. Vite proxies model requests to the local service. The key stays in that service.

## Try a paper and check the output

Use the [synthetic research paper](public/sample-paper.pdf) to check a few concrete outcomes.

| Check | Expected result |
| --- | --- |
| Which dataset was used? | CIFAR-10, supported by the Methods section of the example. |
| What was the initial learning rate? | 0.1, also in Methods. |
| What random seed and measured accuracy were reported? | The example reports neither. The answer should say this explicitly. |
| What happens when the provider returns malformed JSON? | The API returns a readable error without exposing the raw provider response. |

`npm test` verifies attachment validation, output parsing, origin checks, and the missing-evidence instruction with a stubbed provider. The live check above lets you measure current model behavior with your own key. Chat uses a model-generated summary and currently provides no verified page citations.

## Container

Build with `docker build -t research-buddy .`. To serve your own analysis locally, run `docker run --env-file .env.local -p 127.0.0.1:8080:8080 research-buddy`. Put any remote instance behind access controls before providing a server key.
