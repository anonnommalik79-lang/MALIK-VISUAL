# MALIK VISUAL v7 — API integration

## Fast path

1. Copy `.env.example` to `.env`.
2. Put your image endpoint and key in provider 1.
3. Restart `npm start`.
4. Open `http://localhost:3000`.
5. The top status badge will show how many live providers are configured.
6. Press Generate. If provider 1 fails, the router tries provider 2, then provider 3, up to provider 20.

## OpenAI-compatible example

```env
IMAGE_PROVIDER_1_TYPE=openai-images
IMAGE_PROVIDER_1_NAME=My Image API
IMAGE_PROVIDER_1_BASE_URL=https://api.example.com/v1
IMAGE_PROVIDER_1_PATH=/images/generations
IMAGE_PROVIDER_1_API_KEY=secret
IMAGE_PROVIDER_1_MODEL=my-model
IMAGE_PROVIDER_1_AUTH=bearer
```

The router sends roughly:

```json
{
  "model": "my-model",
  "prompt": "your prompt + style/mood/lighting hints",
  "n": 4,
  "size": "1536x1024",
  "response_format": "url"
}
```

## Generic JSON router example

```env
IMAGE_PROVIDER_2_TYPE=generic-json
IMAGE_PROVIDER_2_NAME=Free Model Router
IMAGE_PROVIDER_2_ENDPOINT=https://router.example.com/generate
IMAGE_PROVIDER_2_AUTH=header
IMAGE_PROVIDER_2_API_KEY=secret
IMAGE_PROVIDER_2_API_KEY_HEADER=X-API-Key
```

MALIK VISUAL sends the full payload, including:

- prompt
- model
- style
- aspectRatio
- quality
- count
- referenceImage / referenceImages
- negativePrompt
- adherence / creativity
- seed
- styleStrength / referenceStrength
- mood / lighting

The generic response parser recursively recognizes common fields including URL strings, `url`, `image_url`, `src`, `image`, `images`, `data`, `output`, `outputs`, `result`, `results`, `artifacts`, `media`, `files`, `b64_json` and `base64`.

## Keyless endpoint

```env
IMAGE_PROVIDER_3_TYPE=generic-json
IMAGE_PROVIDER_3_NAME=Keyless provider
IMAGE_PROVIDER_3_ENDPOINT=https://example.com/generate
IMAGE_PROVIDER_3_AUTH=none
```

## Extra body / headers

Some gateways need extra fields:

```env
IMAGE_PROVIDER_1_EXTRA_BODY={"output_format":"png","steps":4}
IMAGE_PROVIDER_1_EXTRA_HEADERS={"X-Client":"MALIK-VISUAL"}
```

## Edit Studio provider

The v7 Edit Studio already calls `POST /api/edit-image`. Configure a generic edit endpoint like this:

```env
EDIT_PROVIDER_1_TYPE=generic-json
EDIT_PROVIDER_1_NAME=My Edit API
EDIT_PROVIDER_1_ENDPOINT=https://api.example.com/edit
EDIT_PROVIDER_1_AUTH=header
EDIT_PROVIDER_1_API_KEY=secret
EDIT_PROVIDER_1_API_KEY_HEADER=X-API-Key
```

The endpoint receives:

```json
{
  "operation": "relight",
  "image": "data:image/... or URL",
  "instruction": "warm sunset light from the left",
  "strength": 55
}
```

Operations used by the UI: `relight`, `inpaint`, `outpaint`, `remove-bg`, `upscale`, `recolor`, `retouch`. Up to 10 ordered edit providers can be configured with `EDIT_PROVIDER_1_...` through `EDIT_PROVIDER_10_...`.

With no edit API configured, the button stays functional in demo mode and returns the input image unchanged. Connect a real edit endpoint and the same UI switches to live output.

## Secrets

Never put API keys in `public/app.js`. Keep keys in `.env`; only `server.mjs` / server adapters should read them.
