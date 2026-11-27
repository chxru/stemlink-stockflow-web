/** Loading / error message shown while a page waits for the API. */
function LoadState({ loading, error, loadingText = "Loading..." }) {
  if (error) {
    return (
      <p role="alert" className="rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-700">
        {error}
      </p>
    );
  }

  if (loading) {
    return (
      <p role="status" className="py-10 text-center text-sm text-muted-foreground">
        {loadingText}
      </p>
    );
  }

  return null;
}

export default LoadState;
