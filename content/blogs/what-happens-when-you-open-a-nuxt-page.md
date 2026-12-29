---
title: "From Request to Hydration: How Nuxt Works Under the Hood"
date: "29.12.2026."
publishedAt: "2026-12-29"
author: "Ilhan Kalač"
image: "/images/blog/nuxt-page/header.webp"
description: "I built the smallest possible Nuxt application, inspected its compiled output, and followed a single request from pressing Enter in the browser to clicking a button on the page."
readingTime: 8
tags: ["Nuxt", "Web Development"]
slug: "what-happens-when-you-open-a-nuxt-page"
---
I started working on the frontend several years ago, building SPAs, and I always had the impression that they do not load fast enough in the browser. When I discovered SSR, I was amazed by how fast a web app can show dynamic data.

That made me curious, so I started investigating how Nuxt handles all of this magic under the hood. I want to share it here, so that everybody can easily understand what is behind it.

To do that, I built the smallest possible Nuxt application on my own computer, inspected its compiled output, and followed a single request from start to finish. Everything in this article runs locally, so my computer is both the server and the user's computer.

## The demo app

I used Nuxt 4.7.0, Vue 3.5.46 and Node 22.18.0. The file names and the compiled code can be different in other versions.

**`app.vue`**

```vue
<script setup lang="ts">
const { data } = await useFetch('/api/message')

const count = ref(0)
</script>

<template>
  <div>
    <h1>{{ data?.message }}</h1>

    <button @click="count++">
      Count: {{ count }}
    </button>
  </div>
</template>
```

**`server/api/message.get.ts`**

```ts
export default defineEventHandler(() => {
  return {
    message: 'Hello from Nitro!'
  }
})
```

**`nuxt.config.ts`**

```ts
export default defineNuxtConfig({
  ssr: true
})
```

`ssr: true` means server-side rendering: the server creates the HTML, not the browser. It is on by default in Nuxt, I wrote it here only to make it visible.

**`file structure`**

```txt
nuxt-demo/
├── app/
│   └── app.vue
├── server/
│   └── api/
│       └── message.get.ts
├── nuxt.config.ts
└── package.json
```

## Before anyone opens the page

We will follow the request from the user's perspective, from pressing Enter to clicking the button. But before that, two things have to be ready: we need to build what we wrote, and we need to have the server running.

### Building the app

Now that we have our basic app written, let's build it. The browser cannot run a `.vue` file, and neither can Node, so `nuxt build` turns our code into plain JavaScript.

When the build is finished, Nuxt creates a new folder called `.output` in the root of our project, next to `app/` and `server/`. These are the files inside it that matter for us:

```txt
nuxt-demo/
├── app/
├── server/
└── .output/                             ← created by the build
    ├── server/
    │   ├── index.mjs                    ← starts the server
    │   └── chunks/
    │       ├── virtual/
    │       │   └── entry.mjs            ← app.vue, for the server
    │       └── routes/
    │           ├── renderer.mjs         ← builds the full page
    │           └── api/
    │               └── message.get.mjs  ← message.get.ts
    └── public/
        └── _nuxt/
            └── BHyXqCP0.js              ← app.vue, for the browser
```

Notice that `app.vue` is there twice: once for the server and once for the browser. These two files are bundles, so besides our `app.vue` they also contain other code that the app needs, like parts of Nuxt. Why do we need both? We will see that in the steps below.

*(The name `BHyXqCP0.js` is generated, so yours will be different.)*

### Starting the Nitro server

Nitro is the server that comes with Nuxt. It receives the requests, runs our API and sends the files to the browser.

This part confused me at first. I had the `.output` folder, but who actually starts the server? The answer is simple: I do.

The build only creates the files, it does not start anything. On a real website, we would now copy the `.output` folder to a server on the internet and start it there. Here everything is on my computer, so the folder stays where it is, and I start it myself:

```bash
node .output/server/index.mjs
```

Node runs this file, and that starts the Nitro server on `localhost:3000`. Everything is ready, and it waits for someone to open the page.

## Step 1: The user opens the page

📄 **File in use:** `.output/server/index.mjs` (the server is running and waiting)

The user opens the browser, types the URL of our app and presses Enter. On a real website that would be something like `example.com`, and in our example it is `localhost:3000`. The browser has nothing yet, so it sends the first request to our server: `GET /`.

## Step 2: The server creates the HTML

📄 **Files in use:** `.output/server/chunks/routes/renderer.mjs` (added by Nuxt), which loads `.output/server/chunks/virtual/entry.mjs` (the server version of `app.vue`), which calls `.output/server/chunks/routes/api/message.get.mjs` (our API)

The request arrives, and Nitro gives it to `renderer.mjs`. Its job is to return a full page, but first it needs the HTML of our app. So it loads our app from `entry.mjs` and asks Vue to render it. Vue does two things, in this order:

1. **Runs the script**: `useFetch('/api/message')` asks for the data. The API is on the same server, so Nitro runs `message.get.mjs` directly, without a real HTTP request. When the data is ready, `count` is created.
2. **Runs the template**: it was compiled into a function that joins the HTML into one string:

   ```js
   _push(`<div${ssrRenderAttrs(_attrs)}><h1>${ssrInterpolate(unref(data)?.message)}</h1><button> Count: ${ssrInterpolate(unref(count))}</button></div>`);
   ```

The parts that never change, like `<h1>` and the word "Count:", are already written in that text. The values from the script, `data?.message` and `count`, are empty spots that the server fills in. It is like a printed form: the text is already there, and the server only writes in the blanks.

> 💡 **The order matters:** the template needs `data`, so the server waits for the API before it sends any HTML.

When it is done, `renderer.mjs` has everything it needs for the page:

- **the HTML string**, which Vue created from our template
- **the data from `useFetch`**, which Nuxt saved in the **SSR context**, an object that exists only for this one request

In the next step, it puts both of them into one full page.

## Step 3: The server sends the HTML

📄 **File in use:** `.output/server/chunks/routes/renderer.mjs` (added by Nuxt, it puts the full page together)

This is the HTML string that Vue created:

```html
<div><h1>Hello from Nitro!</h1><button> Count: 0</button></div>
```

This is not a full page yet, so it adds what is missing:

1. **The HTML document around it**: our HTML goes inside `<div id="__nuxt">`, together with `<head>` and `<body>`.
2. **A link to the JavaScript**: a `<script>` tag that points to the browser version of our app from the build.
3. **The data as JSON**: `renderer.mjs` takes the result of `useFetch` from the SSR context and writes it directly into the same HTML, so it is not sent as a separate request. This is called the **payload**.

This is what the browser receives (shortened):

```html
<!DOCTYPE html>
<html>
  <head>
    <script type="module" src="/_nuxt/BHyXqCP0.js" crossorigin></script>
  </head>
  <body>
    <div id="__nuxt">
      <div><h1>Hello from Nitro!</h1><button> Count: 0</button></div>
    </div>
    <script type="application/json" id="__NUXT_DATA__">
      [..., {"message":4}, "Hello from Nitro!", ...]
    </script>
  </body>
</html>
```

When I first saw this HTML, I did not understand why the message was there twice.

> 💡 **The message is there twice for a reason.** The one in `<h1>` is for the user, who can read it right away. The one in `__NUXT_DATA__` is the same text for the JavaScript, so the browser does not have to call `/api/message` again.

> 💡 **Is the HTML created only once?** No. The build creates only the code, not the HTML. By default, the server creates the HTML again for every request, so each user gets fresh data.

The server has done its job for the first request. The HTML has only a link to the JavaScript, so the browser has to ask for it separately.

## Step 4: The browser shows the page and downloads the JavaScript

📄 **File in use:** `.output/public/_nuxt/BHyXqCP0.js` (the server only sends it)

So basically, the user sees the page right away and can read "Hello from Nitro!". From their perspective, everything happens at once. But if we could pause everything at this moment and click the button, nothing would happen, since our JS code is not attached to that HTML yet. On a slow connection, the user can really notice this.

To make the button work, the browser needs our JavaScript. HTML can only show the button, it does not know what `count++` means. That code is in the browser version from the build, `BHyXqCP0.js`.

Nobody has to click anything for this. In Step 3, the server put a `<script>` tag in the HTML, and for the browser that tag means "download this file". So as soon as it finds the tag, the browser itself sends a second request, for `/_nuxt/BHyXqCP0.js`, and continues to read the page. This time Nitro does not run any of our code, it just sends the file from `.output/public`. The browser runs that file only after it has read the whole HTML.

## Step 5: The page becomes interactive

📄 **File in use:** `BHyXqCP0.js` (now it runs in the browser)

The browser now has the JavaScript and runs it. Two things happen:

1. **The script runs again**: this is the same `<script setup>` that already ran on the server. This time `useFetch` takes the data from `__NUXT_DATA__` instead of calling `/api/message`, and `count` starts from 0.
2. **Vue connects to the HTML**: it goes through the HTML that is already on the page and adds the click listener to our button. It does not create the elements again. This is called **hydration**.

I had heard the word "hydration" many times, but I could not say where exactly it happens. It happens here.

Now the button works, and every click changes `Count` directly in the browser, without asking the server.

> 💡 **Our script runs twice:** once on the server to create the HTML, and once in the browser to make it interactive.

> 💡 **Does this happen on every page?** No, only when the page is opened or refreshed. When the user clicks a `NuxtLink`, the browser already has the app running, so it shows the next page itself and only asks for the code and the data it needs.

## All the steps in one place

| Step | Where | File | What happens |
| --- | --- | --- | --- |
| 1 | Browser → server | `index.mjs` | The user opens the page |
| 2 | Server | `renderer.mjs`, `entry.mjs`, `message.get.mjs` | The HTML is created |
| 3 | Server → browser | `renderer.mjs` | The full page is sent |
| 4 | Browser → server | `BHyXqCP0.js` | The browser shows the page and downloads the JavaScript |
| 5 | Browser | `BHyXqCP0.js` | The button starts to work |

## Let's break it

Everything above was the basic example, where we used `useFetch`, the function built into Nuxt for fetching data. It gets the data on the server, saves it in the HTML inside `__NUXT_DATA__`, and then the browser takes it from there instead of calling the API again.

But what happens if we do not use it, or if the server and the browser do not get the same result? To see that, I broke the app in two ways.

### Experiment 1: `$fetch` instead of `useFetch`

`$fetch` is also built into Nuxt, but it only sends the request. It does not save the result for the browser.

```ts
const data = await $fetch('/api/message')
```

The page looks exactly the same, but the Network tab now shows one more request:

```txt
GET /
GET /_nuxt/Ds_1CRCt.js
GET /api/message        ← new
```

*(The JavaScript file has a new name because the code changed and the app was built again.)*

The API was called twice: once on the server and once in the browser. To see why, I opened the HTML that the server sent (right click, View Page Source) and looked inside the `__NUXT_DATA__` tag, the same one from Step 3.

With `useFetch`, our message is there:

```txt
[..., {"message":4}, "Hello from Nitro!", ...]
```

With `$fetch`, it is not:

```txt
[{"serverRendered":1,"path":2},true,"/"]
```

The numbers are only positions in this list, so this says that the page was rendered on the server and that its path is `/`. There is nothing about our message.

The script runs again in the browser, and since `$fetch` does not look in the payload, it simply sends the request again. `useFetch` solves exactly this: it puts the data in the payload, so the second call is not needed.

### Experiment 2: a random number in the template

```html
<p>{{ Math.random() }}</p>
```

Our script and template run twice, so we get two different numbers. In development, Vue warns us about it in the console:

```txt
Hydration text content mismatch
  - rendered on server: 0.4697135331388369
  - expected on client: 0.9184955037031206
```

Hydration expects the HTML from the server to match what the browser would create. Here it does not, so Vue replaces the server's number with its own. The same can happen with other text that is different on the server and in the browser, like the current time.

> 💡 **In production the warning is much shorter:** only "Hydration completed but contains mismatches", without saying where. So it is best to catch it during development.

## Conclusion

So, what happens when we open a Nuxt page? The build puts our `app.vue` into two bundles, one for the server and one for the browser. When the request arrives, the server runs our script, waits for the data and sends back the full HTML, so we see the content right away. The browser also downloads its own version, runs the same script again and connects it to the HTML that is already there. That is hydration, and only then does the button work.

The two experiments showed what holds this together. When we replaced `useFetch` with `$fetch`, the data was no longer saved in the payload, so the API was called twice. And if the server and the browser do not get the same result, we get a hydration mismatch.

So the magic I was amazed by is not really magic. The page feels fast because the server sends the content already in the HTML, and the JavaScript comes after. One `app.vue` runs in two places, and Nuxt does a lot of work to make it look like one.
