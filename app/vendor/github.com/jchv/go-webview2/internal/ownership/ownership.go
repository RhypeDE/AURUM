// Package ownership scopes an acquired interface reference to the operation
// using it. It is platform independent so native reference lifetime contracts
// can be exercised without a running WebView2 runtime.
package ownership

func Use(release func(), operation func() error) error {
	defer release()
	return operation()
}
