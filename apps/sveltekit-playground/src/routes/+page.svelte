<script>
  import { log } from 'virtual:evlog/log'

  function handleClick() {
    log.info('button', 'Button clicked')
  }
</script>

<h1>evlog SvelteKit Playground</h1>

<p>Check the server console for wide event logs on each request.</p>

<button onclick={handleClick}>Log a client event</button>

<nav>
  <ul>
    <li><a href="/">Home</a></li>
    <li><a href="/test">Test Page</a></li>
    <li><a href="/error">Error Page</a></li>
  </ul>
</nav>
