//go:build js && wasm

package main

import (
	"io"
	"syscall/js"
)

// browserLineReader adapts Worker messages to the line-oriented UCI reader.
// The Go runtime can park this goroutine while the Worker continues handling
// incoming messages and invokes rodentSend.
type browserLineReader struct {
	lines   chan string
	pending []byte
}

var browserSendCallback js.Func

func newUCIInput() io.Reader {
	r := &browserLineReader{lines: make(chan string, 128)}
	browserSendCallback = js.FuncOf(func(this js.Value, args []js.Value) any {
		if len(args) == 0 {
			return nil
		}
		// A bounded queue prevents an unresponsive engine from consuming
		// unbounded memory if a caller floods it with commands.
		select {
		case r.lines <- args[0].String():
		default:
		}
		return nil
	})
	js.Global().Set("rodentSend", browserSendCallback)
	return r
}

func (r *browserLineReader) Read(p []byte) (int, error) {
	for len(r.pending) == 0 {
		line, ok := <-r.lines
		if !ok {
			return 0, io.EOF
		}
		r.pending = append([]byte(line), '\n')
	}
	n := copy(p, r.pending)
	r.pending = r.pending[n:]
	return n, nil
}
