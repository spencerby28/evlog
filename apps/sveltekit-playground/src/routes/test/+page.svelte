<script lang="ts">
  import type { PageData } from './$types'

  let { data }: { data: PageData } = $props()
</script>

<h1>Test Page</h1>
<p>Response time: {data.responseTime}</p>
<a href="/">Back to Home</a>
