# Sandboxed code execution

The interview socket uses `services/codeExecution.service.js` as the only code
execution boundary. Candidate code is never evaluated by the Intervyo Node.js
process. Configure `CODE_EXECUTION_API_URL` to a trusted sandbox provider's
`POST /execute` endpoint and optionally set `CODE_EXECUTION_API_KEY`.

The provider request is JSON:

```json
{
  "language": "python",
  "sourceCode": "print(input())",
  "stdin": "hello",
  "limits": {
    "cpuTimeMs": 2000,
    "wallTimeMs": 5000,
    "memoryMb": 128,
    "outputBytes": 8000
  }
}
```

Return JSON with `status` (`completed`, `compile_error`, `runtime_error`, or
`time_limit_exceeded`), `stdout`, `stderr`, `exitCode`, and optionally `timeMs`.
The provider must actually enforce isolation, network/filesystem restrictions,
resource limits, and output limits; the request fields alone are not a sandbox.
Hidden tests are sent only by the server during final submission, and only
aggregate pass counts are returned to the client.

Without a configured provider, Run Code and code submission return an explicit
configuration error. They do not report fabricated success.
